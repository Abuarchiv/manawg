# Third-party notices

ManaWG itself is licensed under the [Apache License 2.0](LICENSE). The components below are
included in the source or served by the app under their own licences. Dependencies installed by
pnpm keep their own licence files in their packages. Copies of the texts named here are in
[apps/web/public/licenses/](apps/web/public/licenses/), so they ship with every build and Docker
image.

## Fonts

Mona Sans, Newsreader and Inter are licensed under the SIL Open Font License 1.1. The Latin and
Latin Extended subsets of Mona Sans and Newsreader and the static Mona Sans cuts of the statement
PDF are in [apps/web/src/shared/fonts/](apps/web/src/shared/fonts/). Inter is only there as a subset
with the Cyrillic and Greek letters and the Latin letters, currency signs and dashes beyond Mona
Sans, which the PDF uses for names that Mona Sans cannot draw.

| Font | Copyright | Licence text |
| --- | --- | --- |
| Mona Sans | Copyright 2022 The Mona Sans Project Authors (https://github.com/github/mona-sans), with Reserved Font Name "Mona" | [Mona-Sans-OFL.txt](apps/web/public/licenses/Mona-Sans-OFL.txt) |
| Newsreader | Copyright 2020 The Newsreader Project Authors (https://github.com/productiontype/Newsreader) | [Newsreader-OFL.txt](apps/web/public/licenses/Newsreader-OFL.txt) |
| Inter | Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter) | [Inter-OFL.txt](apps/web/public/licenses/Inter-OFL.txt) |

## Native app

The app in [apps/mobile/](apps/mobile/) uses the fonts Mona Sans (Copyright 2022 The Mona Sans
Project Authors, https://github.com/github/mona-sans) and Newsreader (Copyright 2020 The Newsreader
Project Authors, https://github.com/productiontype/Newsreader), both under the SIL Open Font License
1.1. They are installed by pnpm as `@expo-google-fonts/mona-sans` and
`@expo-google-fonts/newsreader`, which contain the licence texts.

The app shows the photos in [apps/web/public/things/](apps/web/public/things/). Their credits and
licence are in [CREDITS.md](apps/web/public/things/CREDITS.md).

## animate-ui

The switch, checkbox and collapsible components in
[apps/web/src/components/animate-ui/](apps/web/src/components/animate-ui/) derive from
[animate-ui](https://github.com/imskyleen/animate-ui), Copyright (c) 2025 Elliot Sutton, and have
been modified. They are licensed under the MIT License with the Commons Clause condition, not under
the Apache License of this repository. The licence text is in
[MIT-Commons-Clause-animate-ui.txt](apps/web/public/licenses/MIT-Commons-Clause-animate-ui.txt).

## shadcn/ui

The components in [apps/web/src/components/ui/](apps/web/src/components/ui/) and
[apps/web/src/shared/shadcn.css](apps/web/src/shared/shadcn.css) derive from
[shadcn/ui](https://github.com/shadcn-ui/ui), licensed under the MIT License, Copyright (c) 2023
shadcn. The licence text is in [MIT-shadcn-ui.txt](apps/web/public/licenses/MIT-shadcn-ui.txt).

```text
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Text recognition (OCR)

The expense import reads screenshots in the browser. The worker, the WebAssembly core and the
model of every app language are served by the app from `/tesseract/`. They are copied from
the installed packages at build time and are not committed. The browser fetches only the models the
interface language needs. All of them are licensed under the Apache License 2.0, whose text is in
[Apache-2.0.txt](apps/web/public/licenses/Apache-2.0.txt). The worker also bundles small MIT and
BSD libraries, listed in `/tesseract/worker.min.js.LICENSE.txt`.

- [tesseract.js](https://github.com/naptha/tesseract.js), the worker.
- [tesseract.js-core](https://github.com/naptha/tesseract.js-core), the WebAssembly build of
  Tesseract.
- The models from [tessdata_best](https://github.com/tesseract-ocr/tessdata_best), packaged as
  `@tesseract.js-data/<code>`: `deu`, `eng`, `spa`, `fra`, `ita`, `nld`, `pol`, `por` and `tur`.

The licence files of the first two and a README naming the sources are placed next to the served
files in `/tesseract/`.
