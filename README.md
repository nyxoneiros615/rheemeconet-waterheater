# Rheem EcoNet Water Heater Card

A Home Assistant dashboard card for Rheem water heaters connected through the [EcoNet integration](https://www.home-assistant.io/integrations/econet/). It shows a line drawing of the heater that fills with the hot water level, with a coil that glows while it heats. The look is based on [Bubble Card](https://github.com/Clooos/Bubble-Card), which you don't need to have installed.

![Two examples of the card, one on standby with a full tank and one heating at 66%](images/preview.png)

You can change the set temperature, mode and Away from the card. Turning the heater off takes a second tap to confirm.

> This card has been tested in a browser with simulated Home Assistant data, but not yet with a real heater.

## Install

### With HACS

1. In [HACS](https://hacs.xyz/), open the three-dot menu and choose **Custom repositories**.
2. Add `https://github.com/nyxoneiros615/rheemeconet-waterheater` with the type **Dashboard**.
3. Open **Rheem EcoNet Water Heater Card** in HACS, download it, then refresh your browser.

### By hand

1. Copy `rheem-econet-card.js` into the `www` folder inside your Home Assistant config folder. If you had to create `www`, restart Home Assistant.
2. In your [dashboard settings](https://my.home-assistant.io/redirect/lovelace_dashboards/), open the three-dot menu, choose **Resources**, and add `/local/rheem-econet-card.js` as a JavaScript module.
3. Refresh your browser.

## Use

Add the card from the card picker, or add a Manual card with:

```yaml
type: custom:rheem-econet-card
entity: water_heater.my_water_heater
```

| Option | Default | Description |
| --- | --- | --- |
| `entity` | Required | Your `water_heater` entity |
| `name` | The entity's name | Title shown on the card |
| `show_modes` | `true` | Show the mode buttons |
| `show_away` | `true` | Show the Away button, if the heater supports it |
| `hide_unknown` | `false` | Hide readings that have no data |
| `entities` | Found automatically | Entity ids for any readings you renamed |

The card finds the other EcoNet entities from the water heater's entity id. If you renamed any, list them under `entities`:

```yaml
type: custom:rheem-econet-card
entity: water_heater.my_water_heater
entities:
  hot_water: sensor.garage_hot_water
  energy: sensor.garage_heater_energy
```

The keys are `running`, `running_state`, `hot_water`, `energy`, `water`, `tank_health`, `compressor`, `valve`, `alerts` and `override`.

## Good to know

- EcoNet reports hot water only as 0, 33, 66 or 100%.
- EcoNet doesn't report the actual water temperature. The number on the drawing is the set temperature.
- Energy and water show "No data" when Home Assistant has no value for them.
- The compressor reading appears only when it has a value.

## Credits

The look of this card is based on [Bubble Card](https://github.com/Clooos/Bubble-Card) by [Clooos](https://github.com/Clooos). The card uses Bubble Card's theme variables and a few of its CSS values, under its [MIT license](https://github.com/Clooos/Bubble-Card/blob/main/LICENSE). The license text is included at the top of `rheem-econet-card.js`.

This project is not affiliated with Bubble Card or Rheem.

## License

[MIT](LICENSE)
