# Vitalyn

Vitalyn is a **healthcare IoT device** that enables remote monitoring of elderly adults. Specifically, Vitalyn aims to serve elderly adults (ages 65+) that live by themselves. Vitalyn's IoT software monitors a patient's physical health and updates the patient's family through an end-to-end encrypted dashboard that only the patient and their selected family members can view. 

Vitalyn's IoT software enables remote monitoring of a patient's physical health in 3 ways:

1. **Apple Health:** Vitalyn connects to Apple health and populates the patient's health data onto a unified dashboard that both they and their family member's can view. Our dashboard makes it easier to understand the patient's physical health and allows their family member's to view it, which the apple health app restricts. Our custom-built ML models track a patient's health, detects anomalies and documents progress. 

2. **Voice Agent:** A voice agent asks the patient a set of critical questions before they take their pills to track their mental aptitude and physical health. It documents critical details and notifies family members through a dashboard. The smart pill dispenser is only unlocked after the patient answers the voice agent. Mental aptitude tests are given weekly and progress checks are taken daily around the same time a patient takes their pills

3. **Smart Pill Dispenser:** A smart pill dispenser sorts what day and times a patient has to take their pills. The pills are locked by the software until the patient answers a voice agent. When a patient misses their pills, they're family member's are notified. 

## Running on Supabase

1. Apply the files in `supabase/migrations/` to a Supabase project, in order.
2. Create users, then add their `profiles` and `care_links` rows server side.
3. Copy `.env.example` to `.env.local`, fill in the project URL and publishable key, and run `npm run dev`.

Without `.env.local` the website runs as an offline demo in the browser.
