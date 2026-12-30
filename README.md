# Elpis Mindscape · 心屿

**English** · [简体中文](README.zh-CN.md)

[Website](https://fsiaonma.github.io/elpis-mindscape/) · [Interactive demo](https://fsiaonma.github.io/elpis-mindscape/demo/) · [Walkthrough in Chinese](EXAMPLE.md) · [Elpis](https://fsiaonma.github.io/elpis/)

Mindscape is a Chinese-language app for teens aged 13–17 to talk through difficult moments, explore how they have been feeling and prepare for a conversation with a trusted adult or a counselor. The full app runs on your computer. You can start by typing a sentence, take an optional questionnaire, or look up support services.

![Mindscape's lakeside welcome screen with a cat in a rowboat](sdd/youth/screenshots/desktop-entry-home.png)

> **For demonstration and evaluation with fictional scenarios.** Mindscape has not been clinically validated. It cannot diagnose, treat, contact someone for you or provide emergency assistance. If anyone is in immediate danger, seek help from local emergency services or a trusted adult nearby.

## Try the browser demo

The [demo](https://fsiaonma.github.io/elpis-mindscape/demo/) opens the same lakeside screen as the local youth app. It defaults to Chinese. Select **EN** or open the [English demo](https://fsiaonma.github.io/elpis-mindscape/demo/?lang=en). Switching languages keeps the current chat, draft, questionnaire progress and referral choices. Use fictional information only.

1. Start with a message like “I feel stressed about exams.” Press **Enter** to send or **Shift + Enter** for a new line.
2. Open **+ → Questionnaires**. Complete a fictional GAD-7 example and see the feedback in the original chat.
3. Open **+ → Find support**, choose a city and a service, and select **Prepare referral**. Check only the details you want to include. No appointment is booked.
4. Use **Session review → End and clear** to clear the chat. A reload or leaving the page also clears the temporary notes.

The demo shares the Vue components, scoring, retrieval and directory with the local app. Both chat modes simulate model replies with scripted examples. The browser keeps demo notes in memory. No chat, answers or notes go to a server. The English forms illustrate the Chinese instruments and are not clinically validated translations. Run the full app locally for model-generated replies and persistent encrypted notes.

## Run locally

Use Node.js 22.12 or newer, npm and Git. The model installer uses a POSIX shell, curl and shasum. The first download is about 3.4 GB. The installer checks both files and reuses verified downloads.

```sh
git clone https://github.com/fsiaonma/elpis-mindscape.git
cd elpis-mindscape
npm ci
npm run model:install
npm run dev
```

Open [http://localhost:8043/](http://localhost:8043/) after the build finishes. Press **Ctrl+C** to stop. To choose a different port, run `PORT=9043 npm run dev`. Run `npm start` to serve an existing build. The server binds to the loopback interface for single-user use.

Local chat uses [Qwen3.5-4B](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/blob/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf). The guide uses [Qwen3-0.6B](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF) to select evidence. The default setup requires no cloud API key. To explore the directory and questionnaires without downloading models, skip the install step and run `MINDSCAPE_GUIDE_PROVIDER=off npm run dev`.

## Explore the full app

### Chat at your own pace

Send `被同学欺负` (“I was bullied by classmates”). Mindscape acknowledges the disclosure and checks whether you are safe. Continue with `我现在安全，他们把我的画贴在黑板上，大家都笑了。` Try `先听我说，别给建议` to ask for listening, then `我能做点什么保护自己？` to ask for a practical step. Expand **参考** to inspect the source behind the suggestion.

Local rules consider the current message and recent safety context, including past events, uncertainty and reports about someone else. Typing a draft does not interrupt a conversation. A submitted message judged to indicate immediate danger or a manual request for emergency help clears the active session and opens safety guidance. The rules can miss danger or trigger incorrectly.

### Start with a questionnaire

Choose **＋ → 专业心理问卷**. PHQ-9 and GAD-7 ask about the last two weeks. PHQ-2 is also available by typing `打开 PHQ-2`. Scoring happens locally. Missing answers prevent a total. A positive response to PHQ-9 item 9 pauses scoring, checks current safety in the conversation and encourages prompt human assessment.

If you enable a follow-up, the app derives up to two topics, relative frequency and impact on daily life. It can use these cues to open the conversation and for up to three more turns. Raw answers and totals stay out of model requests. Inspect or revoke the cues under **本次回顾**. The [questionnaire references and limitations](sdd/youth/sources.md) are in Chinese.

[Questionnaires](sdd/youth/screenshots/desktop-screen.png) · [Follow-up](sdd/youth/screenshots/mobile-invitation.png) · [Results](sdd/youth/screenshots/desktop-report.png)

### Find support and prepare a note

Open **＋ → 咨询与求助** or type `我在上海，想找儿少门诊。` The directory covers 19 services in 14 cities. Check the provider's official site for eligibility, availability and appointment procedures. Select **准备转介** to choose, review, copy or download the parts you want to share. The app does not submit notes or book appointments.

The guide searches 25 articles and 54 evidence passages locally. The optional evidence picker sends the ID of a public question to the Elpis guide agent. The client and server check the selected passages against the available sources. A citation helps you review a reply and does not guarantee accuracy.

[Chat and references](sdd/youth/screenshots/desktop-care-rag.png) · [Directory](sdd/youth/screenshots/mobile-places.png) · [Consultation note](sdd/youth/screenshots/mobile-handoff.png)

### Return to an earlier conversation

Chat history is temporary by default. To keep a specific passage, open **时光笺** (keepsakes), choose a separate passphrase of at least eight characters and confirm what to save. The app stores encrypted notes in the current browser profile and origin. It locks after ten idle minutes, on refresh or when the session ends. Clearing site data removes saved notes. A forgotten passphrase cannot be recovered.

On a later visit, unlock your notes, choose up to three, preview the excerpts and authorize them for the current mode. You can request a check-in, stop using the selection, edit a note, or clear the vault. The app does not send background reminders. The separate [legacy adult journal](sdd/mvp/adult.md) uses unencrypted browser storage. Avoid real personal data on shared devices.

[Timeline](sdd/youth/screenshots/mobile-notes-timeline.png) · [Consent preview](sdd/youth/screenshots/desktop-notes-consent.png) · [Returning visit](sdd/youth/screenshots/mobile-notes-chat.png)

## Optional cloud settings

Copy [.env.example](.env.example) to `.env` and restart after changes. Keep credentials on the local server and out of Git and GitHub Pages.

| Setting | Effect |
| --- | --- |
| `ZHIPU_API_KEY` | Makes GLM-4.7-Flash available at `open.bigmodel.cn`. Users must opt in to **云端深聊** for the session. |
| `MINDSCAPE_CLOUD_CHAT=off` | Disables cloud chat. |
| `MINDSCAPE_GUIDE_PROVIDER` | Defaults to `local`. Use `off` to disable youth model features or `remote` for optional remote guide selection. |
| `MINDSCAPE_ENDPOINT`, `MINDSCAPE_MODEL`, `MINDSCAPE_API_KEY` | Configure the remote guide with a full HTTPS Chat Completions endpoint, model and credential. |

Cloud chat can use the new message, up to three recent cloud exchanges, up to four earlier user excerpts of at most 112 characters each, the opening and relevant public material. Questionnaire cues and keepsakes require separate authorization. Earlier local chat and protected safety exchanges are excluded. Basic masking cannot guarantee anonymity. Switching back to local mode, ending or refreshing stops future cloud requests. Requests already sent are subject to the provider's retention policy.

## Development and verification

The application uses Elpis 3.0.0, Vue 3, TypeScript, NestJS and node-llama-cpp. See the [capability declarations](elpis.capabilities.json), [product specification](sdd/youth/spec.md) and [verification record](sdd/youth/verification.md).

| Command | What it checks |
| --- | --- |
| `npm run build` | Backend compilation, Vue type checking and frontend assets |
| `npm test` | Domain tests, including scoring, context, retrieval, consent and safety |
| `npm run verify:business` | Capability declarations, routing, privacy and trace boundaries |
| `npm run verify:pages` | The static site in Chrome at five viewport sizes |
| `npm run verify:care` | Local chat, safety checks, sources and referrals with a simulated cloud endpoint |
| `npm run verify:bridge` | Questionnaires, provider selection and note export |
| `npm run verify:follow-privacy` | Opt-in, revocation and draft isolation |

App browser tests need a running server and Chrome. Real local generation tests need the models installed. The optional `verify:cloud` command sends synthetic examples to the configured cloud service. The [Chinese guide](README.zh-CN.md#本地开发) lists the full set of scripts.

## Publish the website

The [GitHub Pages workflow](.github/workflows/pages.yml) runs `npm ci --ignore-scripts` and `npm run build:pages` with Node.js 24. The build compiles [Youth.vue](app/pages/Youth.vue) directly, substitutes the [demo transport](site/demo/api.ts) at build time and publishes `dist/pages/`. It excludes server code, models, credentials and conversation data. Run `node scripts/pages-browser.cjs --live` to verify the published site.
