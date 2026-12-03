# Crew Health Monitor

**NASA Space Apps Challenge 2026 · Global Nominee · Team Ghost Code (Ajmer, India)**

Challenge: *Create Health Monitoring Software for Astronauts on Space Missions*

On a Mars mission, a message to Earth can take up to 22 minutes each way. Crew Health Monitor is a web app that keeps guiding astronauts when help from Earth is slow or not available.

**Our aim: continuous medical assistance, with or without Earth communication.**

## What it does
- Tracks astronaut vitals (heart rate, blood pressure, blood sugar, body temperature, SpO2, sleep, mood, exercise) and cabin conditions (radiation, CO2, oxygen, temperature, humidity, pressure).
- Clickable body map and 7-day trends with day-by-day readings.
- Alerts with full guidance: causes, what to do now, when to recheck, when to get help.
- **Personal baseline:** compares each astronaut with their own normal.
- **Sensor reliability:** marks stale, missing or invalid sensor data as Unverified and pauses alerts based on it.
- **Combined analysis:** flags several readings changing together (no diagnosis).
- **Explainable alerts:** status, reason, previous vs current readings, next step.
- **Crew readiness:** Ready, Needs Attention, or Further Assessment Required.
- **Space health indicators:** motion sickness, vision, stress, fatigue, bone and muscle, radiation, cabin.
- **Where you are:** Station, Spacecraft, Moon base, Mars base, Mercury base.
- **Offline mode:** works without the ground link using pre-stored protocols and local records, then syncs when contact returns.
- Eight test scenarios, plus a before vs after comparison page.

Design principle: *Trust the data before trusting the alert.*

## Run it
It is one file with no install and no build. Open `index.html` in a browser.

To publish it for free: GitHub repository, then Settings, Pages, Branch `main`, folder `/ (root)`.

## Important limits
- All readings are **simulated**. The ground link, sync and flight surgeon replies are also simulated.
- Safe ranges are based on NASA documents (OCHMO-TB-004, NASA-STD-3001 Volume 2). No NASA datasets or real astronaut data are used.
- The protocols are prototype rules and need review by medical experts before any real use. Further treatment needs flight surgeon approval.
- The app gives no medical diagnosis.

## NASA resources used
- NASA Human Research Program, Five Hazards of Human Spaceflight: https://www.nasa.gov/hrp/hazards
- NASA OCHMO-TB-004, Carbon Dioxide: https://www.nasa.gov/ochmo-tb-004-carbon-dioxide-2/
- NASA-STD-3001 Volume 2: https://www.nasa.gov/reference/nasa-std-3001-vol-2/

## AI disclosure
This project was built with AI tools:
- **Claude (Anthropic):** app code and text
- **v0 (Vercel):** app design and the body image (AI-generated, labelled in the app)
- **Gemini (Google):** team logo (AI-generated, labelled in the app)
- **ChatGPT (OpenAI):** research and collecting NASA information
- **Gamma:** presentation slides

Fonts: Google Fonts (open source).

## Team Ghost Code
Rehana Bano (team lead), Vanshika Sharma, Purvi Garg, Tanisha Garg, Tanvi Sharma, Sarita Khamokariya.

This project is not made or endorsed by NASA.
