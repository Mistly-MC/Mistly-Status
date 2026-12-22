<div align="center">

<img src="https://mistly.cc/assets/icone.png" alt="Mistly" width="110" />

# Mistly Status

**Is Mistly up? Checked every few minutes.**

Uptime monitor and status page of the Mistly services, powered by [Upptime](https://github.com/upptime/upptime): it runs on GitHub, so it keeps working when our servers do not.

[![Status](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FMistly-MC%2FMistly-Status%2Fmain%2Fbadges%2Fstatus.json&style=flat-square)](https://mistly-mc.github.io/Mistly-Status)
[![Website](https://img.shields.io/badge/website-mistly.cc-8ab4f8?style=flat-square)](https://mistly.cc/)
[![Upptime](https://img.shields.io/badge/powered%20by-Upptime-1abc9c?style=flat-square)](https://upptime.js.org)
[![Discord](https://img.shields.io/badge/Discord-join-5865F2?style=flat-square&logo=discord&logoColor=white)](https://discord.mistly.cc)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[**Status page**](https://mistly-mc.github.io/Mistly-Status) · [**Incidents**](https://github.com/Mistly-MC/Mistly-Status/issues?q=label%3Astatus) · [**Website**](https://mistly.cc/) · [**Discord**](https://discord.mistly.cc) · [**Contact**](mailto:hi@mistly.cc) · [**Launcher**](https://github.com/Mistly-MC/Mistly-Launcher)

</div>

## Live status

<!--live status--> **Waiting for the first check**

<!--start: status pages-->
<!--end: status pages-->

## How it works

- `.upptimerc.yml` lists the services. Add one there, with its `slug`, and push: the page updates itself.
- `Uptime CI` checks them every 5 minutes (GitHub can run it later when it is busy). A service that goes down opens an issue, closed when it comes back.
- `Status page CI` measures the response times and rebuilds the graphs, the table above and the status page, once a day.
- `badges/<slug>.json` holds the state of each service, and `badges/status.json` the overall one, for the READMEs of the other repositories:

```md
![Status](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FMistly-MC%2FMistly-Status%2Fmain%2Fbadges%2Fstatus.json&style=flat-square)
```

The monitored addresses are public. No secret is stored here: the workflows only use GitHub's built-in token.

## License

The configuration and the Upptime template are under the [MIT License](LICENSE). The data in `history/` is under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
