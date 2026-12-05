# OCR experiments (planned later)

The [balance-first mobile plan](../next-iteration.md) puts OCR after the manual
flow and mobile beta. Ticket 120 first evaluates a prebuilt PyTorch-based reader
on consented meter images in isolated backend research. Ticket 121 may add an
optional backend upload that proposes balance and photo time for user confirmation.
Read image metadata when present; otherwise propose the current time. Guest users
must explicitly choose to upload because their image then leaves local storage.
No OCR package, model, upload endpoint or dataset is installed now.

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
