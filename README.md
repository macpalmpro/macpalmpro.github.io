# MacPalm Pro

[![Two taps. One shortcut.](images/en-share.jpg)](https://macpalmpro.github.io/)

Tap the metal on either side of your MacBook’s trackpad to run a shortcut. Pick the side, the timing and the action. A double tap on the left can switch desktops. Two on the right can open Notes and Calendar in sequence.

[Try the interactive demo](https://macpalmpro.github.io/) · [Download for Mac](https://macpalmpro.github.io/#download) · [Setup and privacy](https://macpalmpro.github.io/guide.html) · [Türkçe](https://macpalmpro.github.io/tr.html)

## Try the browser demo

Choose **Try two taps** to zoom out from the browser to the MacBook. Double-tap a glow, or press **F** or **J** twice. Edit each side with its pencil to try your own sequence of up to eight taps. The simulation uses no sensors, runs no commands and forgets the mappings when you reload.

## Before you start

- You need a compatible Apple silicon MacBook running macOS 14 or later. Sensor availability can vary. Tested on a MacBook Pro with M1 Pro.
- The 14-day trial starts at first launch. No card is required. After the trial, preview remains free. A [one-time license](https://macpalmpro.github.io/#premium) enables real actions on one Mac ($9.99 USD) or up to three Macs ($24.99 USD). Select **Access purchase** in your Polar order confirmation email. Copy your MacPalm Pro key from the customer portal and paste it into Settings → License.
- Open Live Signal and calibrate both sides on the surface where you normally work. Keep real actions off while testing recognition. Start with two light taps on one side.
- Choose a preset or create a gesture, select an action, then enable execution. Some actions require Accessibility permission. Motion processing runs locally without microphone access. Trackpad edge gestures are experimental.

## Install

Open the [signed and notarized DMG](https://github.com/macpalmpro/macpalmpro.github.io/releases/latest) and drag MacPalm Pro to Applications. The trial and Premium share one installer. You can also use this repository as a Homebrew tap.

```sh
brew tap macpalmpro/apps https://github.com/macpalmpro/macpalmpro.github.io.git
# If your Homebrew requires trust, review Casks/macpalm-pro.rb first.
brew trust --cask macpalmpro/apps/macpalm-pro
brew install --cask macpalmpro/apps/macpalm-pro
```

## Support and press

[Get the press kit](https://github.com/macpalmpro/macpalmpro.github.io/releases/latest/download/MacPalm-Pro-Press.zip) · [Watch the 25-second tour](https://macpalmpro.github.io/media/en-tour.mp4)

Contact [macpalmpro@tikistudios.io](mailto:macpalmpro@tikistudios.io) with your model, macOS version and the gesture you tried. Keep license keys and personal profiles private.

This repository contains the public site, downloads, update feed and cask. MacPalm Pro is proprietary software.
