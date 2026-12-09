# Implementation decisions

## 09/12/2026

- **Card copy and artwork**. The JSON files preserve the English wording of the original PDFs. Line breaks were joined and the Explain It instruction is stored as a separate field. The wordmark and wave use geometry from the deck. The paper tone is an app surface chosen to frame the original card colors.
- **Typography**. The cover PDF embeds a font called Poppin, identified in its name table as a Calligraphr font. No web distribution license was available for that font. The interface uses the OFL-licensed [Poppins](https://github.com/google/fonts/tree/main/ofl/poppins) and [Abril Fatface](https://github.com/google/fonts/tree/main/ofl/abrilfatface), with licenses bundled alongside the font files. The lettering in the cover is original vector artwork.
- **Setup**. The default names are Player 1 and Player 2, both levels start at Easy, and setup accepts 1 to 99 turns and 0 to 10 jokers per player.
- **Judging**. The partner scores the response. With Switch!, the person who drew the card listens and judges while their partner answers. The turn and its points still belong to the person who drew. Together Is Better keeps the partner as judge and credits both players.
- **Pass and retry**. Pass closes the turn immediately at zero. Second Chance offers its retry after the judge saves a zero. The retry retains the same card and original duration. A passed turn or a positive first score spends the joker.
- **Undo**. Between turns, Undo returns to handoff with the same card next in the deck. It rolls back both players’ scores, the completed turn, deck changes and the joker spent on that turn.
- **Offline updates**. The service worker installs a complete version before activating. The browser checks the service worker for updates, and each release changes its version so the app and card data are cached together.
