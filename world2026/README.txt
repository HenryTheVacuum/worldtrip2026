WESTBOUND - upload this whole world2026 folder to your web root.
The site will then live at yoursite.com/world2026/ (index.html loads automatically).
All links are relative, so the folder can be renamed or moved without breaking anything.

index.html          The hub (map, clocks, climate, country list, paperwork,
                    flight planner). Self-contained: the planner and vaccine
                    panels are embedded, so it works on its own.
flights.html        Stand-alone flight planner (same as the embedded one)
vaccines.html       Stand-alone vaccine checklist (same as the embedded one)
countries/          One page per country, japan.html, korea.html, ... portugal.html.
                    Each country card on index.html links here, and each
                    country page links back to index.html.
countries/_duplicates/bhutan-alt.html  Second Bhutan draft, not linked
countries/_dropped/saudi.html         Saudi Arabia (cut from the route)

Note: planner ticks and vaccine checkboxes are saved in each browser,
so they won't sync between your phone and laptop.

Route rebuilt 19 Dec 2026 from booking confirmations. Everything up to
Port Barton (13 Jan) is flown or booked; after that the dates are estimates.
Stop status (done / now / booked / planned) updates itself from today's date.
If you uploaded an earlier version, delete countries/_deferred/ from the server.
Map coastlines and country borders: Natural Earth 1:50m (public domain).
