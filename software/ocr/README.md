# OCR

Task 133 replaces Task 132's inaccurate browser OCR with a small Gemini request
from Monitor's backend. The shared Add Balance form works on the website and
bundled mobile app. A selected photo is sent to Google for a suggested remaining
kWh value; the user edits and confirms it and the observation time before saving.
Monitor does not store the photo. Manual entry and local phone history work offline.

Tickets 120–121 remain deferred in-house research/integration if user demand
justifies it. No in-house OCR package, model or dataset is installed now.
Tasks 131/132 remain in ticket history.

Historical Tickets 12–15 covered labelled photos, recognition, balance parsing
and unclear-result handling. Preserve the earlier embedded approach below as
research context; it is not the current integration target.

## Preserved embedded research

1. Use saved, consented meter photos as the camera input.
2. Crop the display consistently and label the correct digits, decimal and unit.
3. Test simple display-specific recognition before adding a neural model.
4. If needed, use familiar Python/PyTorch tooling for a small digit model.
5. Measure accuracy on held-out images, including glare and changing digits.
6. Evaluate export/runtime/operator support and peak RAM on the actual ESP32.

Saved-photo tests exercise the pipeline, not a full ESP32-CAM emulator.
An exported model runs through a compatible embedded inference runtime, not
desktop PyTorch installed on the MCU. Five-minute inference may be acceptable
for an experiment but does not remove memory limits or prove monthly reading
reliability. Backend-hosted inference would be the simplest future integration
for rapid experimentation. Device inference would remain a later measured option;
neither direction is approved or evidence of accuracy, latency or embedded
suitability.

Keep large/private local datasets and weights in ignored `data/` and
`models/`; document provenance and reproducible training/export when added.
Only small sanitised fixtures should be considered for version control.

Any future OCR must represent unreadable images as failures, never guessed balances.
Sampling frequency must support the desired history/alerts; a monthly summary
does not require, or justify, capturing only once a month.
