# Logo

The calculator shows the logo beside DEL and AC, or the title "Calculator" if there is no file here.

| File | Use |
|---|---|
| `logo-dark.svg` or `logo-dark.png` | Light lettering, for the dark theme. If it is the only file, the light theme shows its name in black and its symbol in colour |
| `logo.svg` or `logo.png` | Dark lettering, for the light theme. If it is the only file, both themes use it |

- Use the official files as they are, with a transparent background. SVG is best; a PNG should be at least 120 px high.
- A logo about 4 times as wide as it is high fills the space best. Any other shape is fitted without distortion.
- That black name depends on where the symbol ends in the current `logo-dark.png`. If you replace it with a different design, adjust `.black-name` in `styles.css`, or add `logo.svg`.
- Restart or rebuild the app after adding a file.
