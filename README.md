# Fireside Chats website

Live: https://tlarkin-commits.github.io/fireside-chats-site/ (GitHub Pages, published from `docs/`).

- **Shows:** edit `docs/gigs.js` (one block per show; upcoming vs past and the "Next show" highlight are automatic). Optional `poster` adds a Flyer button.
- **Signups:** the form posts to FormSubmit, which emails each signup to firesidechats5@gmail.com (check Spam). Signups are logged in the "Fireside Chats – Email Signups" Google Sheet in the band Drive.
- **QR code:** `docs/qr/` (print PNG, web PNG, SVG, flyer card). Rebuild with `python make_qr.py` (needs `segno` + `pillow`).
- **Photos:** `docs/img/photos/` (real photos only) and `docs/img/posters/` (gig flyers from past Mailchimp campaigns). Oscar's art is in `docs/img/`.
