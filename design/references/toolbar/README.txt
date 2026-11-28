I've split the toolbar into three drop-in files with no demo page or mockup content: toolbar.html, toolbar.css and toolbar.js. It looks like the design you uploaded, minus the expand-sidebar button at the bottom, since you won't be using it. That leaves the filled + on top, then Dashboard, Journal, Reports, Playbooks, a divider and Settings.

To add it to your app:

Remove your old sidebar markup and its CSS.
Paste the contents of toolbar.html just inside <body>.
Add <link rel="stylesheet" href="toolbar.css"> in <head>.
Add <script src="toolbar.js"></script> before </body>.
Give your main content about 84px of left padding, so the toolbar and its active label don't sit on top of your page.

Then connect it to your app with these two events:

js
document.addEventListener('toolbar:add', () => {
  // open your "Add trade" modal
});

document.addEventListener('toolbar:navigate', (e) => {
  // e.detail.page is "dashboard", "journal", "reports", "playbooks" or "settings"
});

If you change pages some other way, call IzakamiToolbar.setActive('reports') to keep the highlight correct. The N and 1–5 shortcuts work out of the box and pause while you're typing in a field or note.

The toolbar is dark by default and switches to a light version when <html> has data-theme="light". If your Light button works differently, tell me how and I'll adjust that selector.