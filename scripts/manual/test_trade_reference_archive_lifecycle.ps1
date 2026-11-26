[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
$results = New-Object System.Collections.Generic.List[object]
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("IzakamiJournal-ArchiveTest-" + [guid]::NewGuid().ToString("N"))
$stdoutPath = Join-Path $tempRoot "uvicorn.stdout.log"
$stderrPath = Join-Path $tempRoot "uvicorn.stderr.log"
$serverProcess = $null
$serverReady = $false
$baseUrl = $null
$conceptId = "C01"
$playbookId = "PB01"

function Add-TestResult {
    param([string]$Name, [bool]$Passed, [string]$Details)
    $results.Add([PSCustomObject]@{
        Test = $Name
        Result = if ($Passed) { "PASS" } else { "FAIL" }
        Details = $Details
    })
}

function Invoke-ApiRequest {
    param(
        [Parameter(Mandatory = $true)][ValidateSet("GET", "POST")][string]$Method,
        [Parameter(Mandatory = $true)][string]$Path,
        [object]$Body = $null
    )

    $uri = "$baseUrl/$($Path.TrimStart('/'))"
    $request = @{ Uri = $uri; Method = $Method; UseBasicParsing = $true }
    if ($null -ne $Body) {
        $request.ContentType = "application/json"
        $request.Body = $Body | ConvertTo-Json -Depth 10 -Compress
    }

    try {
        $response = Invoke-WebRequest @request
        $json = $null
        if ($response.Content) { $json = $response.Content | ConvertFrom-Json }
        return [PSCustomObject]@{ StatusCode = [int]$response.StatusCode; Json = $json; ErrorBody = $null }
    }
    catch {
        $statusCode = 0
        $errorBody = $null
        if ($_.Exception.Response) {
            try { $statusCode = [int]$_.Exception.Response.StatusCode } catch {}
        }
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $errorBody = $_.ErrorDetails.Message
        }
        elseif ($_.Exception.Response) {
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                if ($stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    try { $errorBody = $reader.ReadToEnd() } finally { $reader.Dispose() }
                }
            }
            catch { $errorBody = $_.Exception.Message }
        }
        else {
            $errorBody = $_.Exception.Message
        }
        return [PSCustomObject]@{ StatusCode = $statusCode; Json = $null; ErrorBody = $errorBody }
    }
}

function Set-ArchiveState {
    param(
        [ValidateSet("concept", "playbook")][string]$EntityType,
        [string]$Id,
        [bool]$Archived
    )
    $action = if ($Archived) { "archive" } else { "restore" }
    $response = Invoke-ApiRequest -Method POST -Path "api/$($EntityType)s/$Id/$action"
    if ($response.StatusCode -ne 200 -or $null -eq $response.Json -or $response.Json.is_archived -ne $Archived) {
        throw "Failed to set $EntityType $Id archived=$Archived. HTTP $($response.StatusCode). $($response.ErrorBody)"
    }
    return $response.Json
}

function Get-EntityById {
    param([object[]]$Items, [string]$Id)
    return $Items | Where-Object { $_.id -eq $Id } | Select-Object -First 1
}

Write-Host "Trade reference archive lifecycle manual test" -ForegroundColor Cyan
Write-Host "Target: isolated temporary SQLite database (live journal data is not used)"
Write-Host "Mutating: yes, temporary archive/restore API calls against C01 and PB01"
Write-Host "Cleanup: restore baseline state, stop isolated server, and delete temporary data directory"
Write-Host "Prerequisites: run from a repository checkout with the project Python dependencies installed."
Write-Host ""

try {
    New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
    $pythonCommand = Get-Command python -ErrorAction Stop
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
    $listener.Stop()
    $baseUrl = "http://127.0.0.1:$port"

    $originalDataDirectory = $env:IZAKAMI_JOURNAL_DATA_DIR
    try {
        $env:IZAKAMI_JOURNAL_DATA_DIR = Join-Path $tempRoot "data"
        $serverProcess = Start-Process -FilePath $pythonCommand.Source -ArgumentList @("-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--host", "127.0.0.1", "--port", "$port") -WorkingDirectory $repoRoot -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    }
    finally {
        if ($null -eq $originalDataDirectory) {
            Remove-Item Env:IZAKAMI_JOURNAL_DATA_DIR -ErrorAction SilentlyContinue
        }
        else {
            $env:IZAKAMI_JOURNAL_DATA_DIR = $originalDataDirectory
        }
    }

    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ($serverProcess.HasExited) { break }
        try {
            $health = Invoke-RestMethod -Uri "$baseUrl/api/health" -Method Get -TimeoutSec 2
            if ($health.status -eq "ok" -and $health.application -eq "izakami-journal") {
                $serverReady = $true
                break
            }
        }
        catch {}
        Start-Sleep -Seconds 1
    }

    $startupDetails = "Started isolated FastAPI process on $baseUrl with a temporary IZAKAMI_JOURNAL_DATA_DIR."
    if (-not $serverReady) {
        $startupDetails = "Isolated backend did not become healthy within 30 seconds."
        if (Test-Path $stderrPath) { $startupDetails += " stderr: " + ((Get-Content $stderrPath -Tail 30) -join " ") }
    }
    Add-TestResult "Isolated backend startup" $serverReady $startupDetails

    if ($serverReady) {
        try {
            $conceptsResponse = Invoke-ApiRequest -Method GET -Path "api/concepts"
            $playbooksResponse = Invoke-ApiRequest -Method GET -Path "api/playbooks"
            $concept = Get-EntityById -Items @($conceptsResponse.Json) -Id $conceptId
            $playbook = Get-EntityById -Items @($playbooksResponse.Json) -Id $playbookId
            $baselinePassed = (
                $conceptsResponse.StatusCode -eq 200 -and
                $playbooksResponse.StatusCode -eq 200 -and
                $null -ne $concept -and
                $null -ne $playbook -and
                $concept.is_archived -eq $false -and
                $playbook.is_archived -eq $false -and
                @($playbook.selected_concept_ids) -contains $conceptId
            )
            Add-TestResult "Isolated source-faithful baseline" $baselinePassed "Expected active C01 and PB01 with the original PB01-to-C01 relationship."
            if (-not $baselinePassed) { throw "The isolated database did not contain the expected active C01/PB01 baseline and relationship." }

            $conceptArchive = Set-ArchiveState -EntityType "concept" -Id $conceptId -Archived $true
            Add-TestResult "Concept archive action" ($conceptArchive.is_archived -eq $true) "POST /api/concepts/$conceptId/archive returned is_archived=true."

            $allConcepts = Invoke-ApiRequest -Method GET -Path "api/concepts"
            $activeConcepts = Invoke-ApiRequest -Method GET -Path "api/concepts?active_only=true"
            $tradeOptionsAfterConceptArchive = Invoke-ApiRequest -Method GET -Path "api/trade-options"
            $playbooksAfterConceptArchive = Invoke-ApiRequest -Method GET -Path "api/playbooks"
            $archivedConcept = Get-EntityById -Items @($allConcepts.Json) -Id $conceptId
            $pbWithArchivedConcept = Get-EntityById -Items @($playbooksAfterConceptArchive.Json) -Id $playbookId
            $conceptFilteringPassed = (
                $allConcepts.StatusCode -eq 200 -and
                $activeConcepts.StatusCode -eq 200 -and
                $tradeOptionsAfterConceptArchive.StatusCode -eq 200 -and
                $null -ne $archivedConcept -and
                $archivedConcept.is_archived -eq $true -and
                $null -eq (Get-EntityById -Items @($activeConcepts.Json) -Id $conceptId) -and
                $null -eq (Get-EntityById -Items @($tradeOptionsAfterConceptArchive.Json.concepts) -Id $conceptId) -and
                $null -ne $pbWithArchivedConcept -and
                @($pbWithArchivedConcept.selected_concept_ids) -contains $conceptId
            )
            Add-TestResult "Archived Concept filtering and relationship retention" $conceptFilteringPassed "C01 remains readable as archived, is excluded from active selections, and remains selected by PB01."
            if (-not $conceptFilteringPassed) { throw "Archived Concept filtering or PB01 relationship retention did not match the contract." }

            $conceptHistory = Invoke-ApiRequest -Method POST -Path "api/trade-references/resolve" -Body @{ playbook_id = $playbookId; concept_ids = @($conceptId) }
            $conceptHistoryPassed = (
                $conceptHistory.StatusCode -eq 200 -and
                $conceptHistory.Json.playbook.id -eq $playbookId -and
                $conceptHistory.Json.playbook.is_archived -eq $false -and
                $conceptHistory.Json.concepts.Count -eq 1 -and
                $conceptHistory.Json.concepts[0].id -eq $conceptId -and
                $conceptHistory.Json.concepts[0].is_archived -eq $true
            )
            Add-TestResult "Historical resolution of archived Concept" $conceptHistoryPassed "Resolver returns C01 with is_archived=true while PB01 remains active."
            if (-not $conceptHistoryPassed) { throw "The resolver did not return the archived Concept with its archive indicator." }

            $playbookArchive = Set-ArchiveState -EntityType "playbook" -Id $playbookId -Archived $true
            Add-TestResult "Playbook archive action" ($playbookArchive.is_archived -eq $true) "POST /api/playbooks/$playbookId/archive returned is_archived=true."

            $allPlaybooks = Invoke-ApiRequest -Method GET -Path "api/playbooks"
            $activePlaybooks = Invoke-ApiRequest -Method GET -Path "api/playbooks?active_only=true"
            $tradeOptionsAfterBothArchived = Invoke-ApiRequest -Method GET -Path "api/trade-options"
            $archivedPlaybook = Get-EntityById -Items @($allPlaybooks.Json) -Id $playbookId
            $playbookFilteringPassed = (
                $allPlaybooks.StatusCode -eq 200 -and
                $activePlaybooks.StatusCode -eq 200 -and
                $tradeOptionsAfterBothArchived.StatusCode -eq 200 -and
                $null -ne $archivedPlaybook -and
                $archivedPlaybook.is_archived -eq $true -and
                @($archivedPlaybook.selected_concept_ids) -contains $conceptId -and
                $null -eq (Get-EntityById -Items @($activePlaybooks.Json) -Id $playbookId) -and
                $null -eq (Get-EntityById -Items @($tradeOptionsAfterBothArchived.Json.playbooks) -Id $playbookId)
            )
            Add-TestResult "Archived Playbook filtering and relationship retention" $playbookFilteringPassed "PB01 remains readable as archived, is excluded from active selections, and retains its C01 relationship."
            if (-not $playbookFilteringPassed) { throw "Archived Playbook filtering or relationship retention did not match the contract." }

            $bothArchivedHistory = Invoke-ApiRequest -Method POST -Path "api/trade-references/resolve" -Body @{ playbook_id = $playbookId; concept_ids = @($conceptId) }
            $bothArchivedPassed = (
                $bothArchivedHistory.StatusCode -eq 200 -and
                $bothArchivedHistory.Json.playbook.is_archived -eq $true -and
                $bothArchivedHistory.Json.concepts.Count -eq 1 -and
                $bothArchivedHistory.Json.concepts[0].is_archived -eq $true
            )
            Add-TestResult "Historical resolution when both references are archived" $bothArchivedPassed "Resolver returns PB01 and C01 with is_archived=true."
            if (-not $bothArchivedPassed) { throw "The resolver did not return both archived historical references." }

            $restoredConcept = Set-ArchiveState -EntityType "concept" -Id $conceptId -Archived $false
            $restoredPlaybook = Set-ArchiveState -EntityType "playbook" -Id $playbookId -Archived $false
            $restoredOptions = Invoke-ApiRequest -Method GET -Path "api/trade-options"
            $restoredHistory = Invoke-ApiRequest -Method POST -Path "api/trade-references/resolve" -Body @{ playbook_id = $playbookId; concept_ids = @($conceptId) }
            $restorePassed = (
                $restoredConcept.is_archived -eq $false -and
                $restoredPlaybook.is_archived -eq $false -and
                $restoredOptions.StatusCode -eq 200 -and
                $null -ne (Get-EntityById -Items @($restoredOptions.Json.concepts) -Id $conceptId) -and
                $null -ne (Get-EntityById -Items @($restoredOptions.Json.playbooks) -Id $playbookId) -and
                $restoredHistory.StatusCode -eq 200 -and
                $restoredHistory.Json.playbook.is_archived -eq $false -and
                $restoredHistory.Json.concepts[0].is_archived -eq $false
            )
            Add-TestResult "Restore returns references to active selection" $restorePassed "C01 and PB01 are active in trade options and resolver archive flags return to false."
            if (-not $restorePassed) { throw "Restored references were not returned as active." }
        }
        catch {
            Add-TestResult "Archive lifecycle execution" $false $_.Exception.Message
        }
        finally {
            $cleanupPassed = $true
            $cleanupDetails = "C01 and PB01 restored to the isolated database's original active baseline."
            try {
                Set-ArchiveState -EntityType "concept" -Id $conceptId -Archived $false | Out-Null
                Set-ArchiveState -EntityType "playbook" -Id $playbookId -Archived $false | Out-Null
                $finalConcepts = Invoke-ApiRequest -Method GET -Path "api/concepts"
                $finalPlaybooks = Invoke-ApiRequest -Method GET -Path "api/playbooks"
                $finalOptions = Invoke-ApiRequest -Method GET -Path "api/trade-options"
                $finalConcept = Get-EntityById -Items @($finalConcepts.Json) -Id $conceptId
                $finalPlaybook = Get-EntityById -Items @($finalPlaybooks.Json) -Id $playbookId
                $cleanupPassed = (
                    $finalConcepts.StatusCode -eq 200 -and
                    $finalPlaybooks.StatusCode -eq 200 -and
                    $finalOptions.StatusCode -eq 200 -and
                    $null -ne $finalConcept -and
                    $null -ne $finalPlaybook -and
                    $finalConcept.is_archived -eq $false -and
                    $finalPlaybook.is_archived -eq $false -and
                    $null -ne (Get-EntityById -Items @($finalOptions.Json.concepts) -Id $conceptId) -and
                    $null -ne (Get-EntityById -Items @($finalOptions.Json.playbooks) -Id $playbookId) -and
                    @($finalPlaybook.selected_concept_ids) -contains $conceptId
                )
                if (-not $cleanupPassed) { $cleanupDetails = "Final isolated database baseline verification failed." }
            }
            catch {
                $cleanupPassed = $false
                $cleanupDetails = "Cleanup error: $($_.Exception.Message)"
            }
            Add-TestResult "Restore isolated baseline state" $cleanupPassed $cleanupDetails
        }
    }
}
catch {
    Add-TestResult "Isolated backend startup/execution" $false $_.Exception.Message
}
finally {
    if ($serverProcess -and -not $serverProcess.HasExited) {
        Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
        try { $serverProcess.WaitForExit(5000) | Out-Null } catch {}
    }
    if (Test-Path $tempRoot) { Remove-Item -Path $tempRoot -Recurse -Force -ErrorAction SilentlyContinue }
}

Write-Host ""
$results | Format-Table -AutoSize
$failed = @($results | Where-Object { $_.Result -eq "FAIL" }).Count
$passed = @($results | Where-Object { $_.Result -eq "PASS" }).Count
Write-Host ""
Write-Host "Summary: $passed passed; $failed failed; $($results.Count) total."
if ($failed -gt 0) { exit 1 }
exit 0
