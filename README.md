# FoodBridge — Turning Surplus into Sustenance

FoodBridge is a browser-based food-rescue demo that connects surplus-food
donations with NGOs and volunteers. The interface includes donation listings,
search and filters, map markers, pickup tracking, a dashboard, and a delivery
impact view.

## Run locally

Open `index.html` in a modern browser. The app uses browser `localStorage` for
demo data and does not require a backend or package installation. An internet
connection is needed for the hosted fonts, icons, Leaflet assets, and map tiles.

## Try the workflow

1. Browse the seeded donation listings or submit the donation form.
2. Request a pickup from a currently available listing.
3. Follow the simulated pickup progress in the tracking dialog.
4. Register an NGO or volunteer to see the dashboard update.

Pickup status changes are simulated in the browser; this is not a live dispatch
service. Data is local to the current browser and can be cleared with its site
data settings.

## Tests

Run the pickup availability tests with Node.js:

```sh
node --test tests/*.test.js
```
