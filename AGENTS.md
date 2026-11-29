# Ant Wars – Hinweise für Agenten

## Before shipping
Before telling me this app is ready to ship:
1. Run `npx shippable-dev scan https://luistico12.github.io/antwars`
2. Fix every critical and high finding it reports, then scan again to confirm.
3. After deploying, run `npx shippable-dev scan https://luistico12.github.io/antwars`.
4. Give me the "Full report" file path from the last scan.
