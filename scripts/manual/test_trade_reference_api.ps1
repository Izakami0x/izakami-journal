[CmdletBinding()]
param(
    [string]$BaseUrl = "http://127.0.0.1:8000"
)

$ErrorActionPreference = "Stop"
$endpoint = "$($BaseUrl.TrimEnd('/'))/api/trade-references/resolve"

function Invoke-ApiTestRequest {
    param([Parameter(Mandatory = $true)][hashtable]$Body)

    $json = $Body | ConvertTo-Json -Depth 10 -Compress
    try {
        $response = Invoke-WebRequest -Uri $endpoint -Method Post -ContentType "application/json" -Body $json -UseBasicParsing
        return [PSCustomObject]@{ StatusCode = [int]$response.StatusCode; Json = ($response.Content | ConvertFrom-Json); ErrorBody = $null }
    }
    catch {
        $statusCode = 0
        $errorBody = $null
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }

        # Windows PowerShell 5.1 exposes the non-2xx response payload through
        # ErrorDetails.Message; the underlying WebException response stream may
        # already be consumed or unavailable through Invoke-WebRequest.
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

$results = New-Object System.Collections.Generic.List[object]
function Add-TestResult {
    param([string]$Name, [bool]$Passed, [string]$Details)
    $results.Add([PSCustomObject]@{
        Test = $Name
        Result = if ($Passed) { "PASS" } else { "FAIL" }
        Details = $Details
    })
}

Write-Host "Trade reference API manual test suite" -ForegroundColor Cyan
Write-Host "Endpoint: $endpoint"
Write-Host "These tests are read-only and do not modify journal data."
Write-Host ""

# Active-only selection options baseline.
try {
    $options = Invoke-RestMethod -Uri "$($BaseUrl.TrimEnd('/'))/api/trade-options" -Method Get
    $conceptIds = @($options.concepts | ForEach-Object { $_.id })
    $playbookIds = @($options.playbooks | ForEach-Object { $_.id })
    $expectedConceptIds = @("C01", "C02", "C03", "C04", "C05", "C06", "C07", "C08", "C09", "C10", "C11", "C12", "C13", "C14", "C15", "C16")
    $missingConcepts = @($expectedConceptIds | Where-Object { $_ -notin $conceptIds })
    $optionsPassed = ($missingConcepts.Count -eq 0 -and "PB01" -in $playbookIds)
    $optionsPassed = $optionsPassed -and (@($options.concepts | Where-Object { $_.is_archived -ne $false }).Count -eq 0)
    $optionsPassed = $optionsPassed -and (@($options.playbooks | Where-Object { $_.is_archived -ne $false }).Count -eq 0)
    Add-TestResult "Active trade options baseline" $optionsPassed "Expected baseline C01-C16 and PB01 with no archived entries; received $($conceptIds.Count) Concepts and $($playbookIds.Count) Playbooks"
}
catch {
    Add-TestResult "Active trade options baseline" $false $_.Exception.Message
}

# Valid stable references, current labels/roles, archive flags, and submitted Concept order.
$valid = Invoke-ApiTestRequest -Body @{ playbook_id = "PB01"; concept_ids = @("C01", "C02") }
$validPassed = $valid.StatusCode -eq 200
if ($validPassed) {
    $validPassed = (
        $valid.Json.playbook.id -eq "PB01" -and
        $valid.Json.playbook.name -eq "Playbook 1 - Reversal Setup" -and
        $valid.Json.concepts.Count -eq 2 -and
        $valid.Json.concepts[0].id -eq "C01" -and
        $valid.Json.concepts[1].id -eq "C02" -and
        $valid.Json.concepts[0].role -eq "REQUIRED" -and
        $valid.Json.concepts[1].role -eq "REQUIRED" -and
        $valid.Json.playbook.is_archived -eq $false -and
        $valid.Json.concepts[0].is_archived -eq $false -and
        $valid.Json.concepts[1].is_archived -eq $false
    )
}
Add-TestResult "Valid references and response content" $validPassed "Expected PB01, ordered C01/C02, current labels/roles, and active flags; HTTP $($valid.StatusCode)"

# Unknown Playbook ID.
$unknownPlaybook = Invoke-ApiTestRequest -Body @{ playbook_id = "INVALID_PB"; concept_ids = @("C01") }
$passed = $unknownPlaybook.StatusCode -eq 422 -and $unknownPlaybook.ErrorBody -match "Unknown Playbook ID: INVALID_PB"
Add-TestResult "Unknown Playbook ID rejected" $passed "Expected HTTP 422 and Unknown Playbook ID detail; HTTP $($unknownPlaybook.StatusCode)"

# Unknown Concept ID.
$unknownConcept = Invoke-ApiTestRequest -Body @{ playbook_id = "PB01"; concept_ids = @("INVALID_C") }
$passed = $unknownConcept.StatusCode -eq 422 -and $unknownConcept.ErrorBody -match "Unknown Concept ID"
Add-TestResult "Unknown Concept ID rejected" $passed "Expected HTTP 422 and Unknown Concept ID detail; HTTP $($unknownConcept.StatusCode)"

# Duplicate Concept IDs.
$duplicateConcept = Invoke-ApiTestRequest -Body @{ playbook_id = "PB01"; concept_ids = @("C01", "C01") }
$passed = $duplicateConcept.StatusCode -eq 422 -and $duplicateConcept.ErrorBody -match "duplicate|unique|Concept references"
Add-TestResult "Duplicate Concept IDs rejected" $passed "Expected HTTP 422 duplicate-reference validation; HTTP $($duplicateConcept.StatusCode)"

# Unexpected request fields.
$extraField = Invoke-ApiTestRequest -Body @{ playbook_id = "PB01"; concept_ids = @("C01"); unexpected = "manual-test" }
$passed = $extraField.StatusCode -eq 422
Add-TestResult "Unexpected request field rejected" $passed "Expected HTTP 422 for extra field; HTTP $($extraField.StatusCode)"

Write-Host ""
$results | Format-Table -AutoSize
$failed = @($results | Where-Object { $_.Result -eq "FAIL" }).Count
$passedCount = @($results | Where-Object { $_.Result -eq "PASS" }).Count
Write-Host ""
Write-Host "Summary: $passedCount passed; $failed failed; $($results.Count) total."
if ($failed -gt 0) { exit 1 }
exit 0
