# Person verification

**Written: 2026-12-18** (family 5). State: programmed, uncommitted, unpublished; exported from
`src/index.js`. The pure rules pass their tests. The 117 stories ran in Storybook against a stand-in
service and a stand-in camera and microphone, and pass (see "Not verified" for what that leaves
out). Nothing here has been mounted in a product nor run against a real
backend. The design was approved by the founder (canvas "Veripass: pantallas de acceso", boards
`Ver-*`, `Telefono-ver-*` and `Seg-rostro-voz`).

How a person proves who they are: their data, their document, their face, and the result said as it
is. Around it, the pieces a product shows (the level, a banner, a button, a seal), the step handed
to a phone, the voice, the challenge that confirms a delicate action, the pad of a handwritten
signature and the group "Rostro y voz" of the security of the account. Source in
`src/components/identity/person-verification/` and `src/components/security/account/biometrics/`.

## What a product mounts

| Component                            | Hook                            | What it is                                                                                         |
| ------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `VeripassPersonVerification`         | `usePersonVerification`         | The assistant: four steps in a dialog of one size, or in the flow of the page                      |
| `VeripassPersonVerificationCard`     | `usePersonVerificationStatus`   | The level of the signed-in person in its three states, with the three parts and the way in. Above it, what organizations asked of the person |
| none (drawn by the card)             | `usePersonVerificationRequests` | What organizations asked of the signed-in person, and putting a request away                       |
| `VeripassPersonVerificationBanner`   | `usePersonVerificationStatus`   | A line for the top of a page: not verified, halfway or verified                                    |
| `VeripassPersonVerificationButton`   | `usePersonVerificationStatus`   | The button that stands alone. Once verified it is the seal                                         |
| `VeripassPersonVerificationSeal`     | none                            | The level in a line of a list: an icon and two or three words. It asks nothing                     |
| `VeripassPersonVerificationRecord`   | none                            | The notice of a record the host already has (a profile). It asks nothing                           |
| `VeripassPersonVerificationData`     | `usePersonVerificationData`     | The step of the data, alone                                                                        |
| `VeripassPersonVerificationDocument` | `usePersonVerificationDocument` | The step of the document, alone: camera or file, each side, the reading and what was read          |
| `VeripassFaceCapture`                | `useFaceCapture`                | The ring of marks and the turns of the head: enrols the face of the signed-in person               |
| `VeripassPersonVerificationHandoff`  | `usePersonVerificationHandoff`  | The link for a phone: create it, show it as a code and a text, follow it, cancel it, continue      |
| `VeripassPersonVerificationPhone`    | `usePersonVerificationPhone`    | The page of the phone: reads the link from the fragment of the address and runs the face step      |
| `VeripassVoiceEnrolment`             | `useVoiceCapture`               | Three phrases said aloud, with the level of the voice drawn live                                   |
| `VeripassBiometricChallenge`         | `useBiometricChallenge`         | The dialog that confirms a delicate action with the face or the voice                              |
| `VeripassSignaturePad`               | `useSignaturePad`               | A signature drawn by hand, answered as strokes `[[x, y, t], ...]`                                  |
| `VeripassSecurityBiometrics`         | `useSecurityBiometrics`         | The group "Rostro y voz" of the account: enrol, erase. `VeripassAccountSecurity` already mounts it |

A hook answers the state and the actions without drawing anything. A component is that hook plus
the approved look. A host that draws its own screen and keeps only the capture takes
`FaceCaptureStage`, `VoiceCaptureStage` and `SignaturePad`, which draw what their hook answers.

Texts: `PERSON_VERIFICATION_COPY`, `personVerificationCopyOf` (`en`, `es`, `zh`);
`SECURITY_BIOMETRICS_COPY`, `securityBiometricsCopyOf` for the group of the account. The names of
levels, parts, events and limits are in `shared/verification-flow.js` (`VERIFICATION_LEVELS`,
`VERIFICATION_PARTS`, `VERIFICATION_EVENTS`, `SAMPLE_LIMITS`, `SIGNATURE_LIMITS`).

```jsx
import { VeripassPersonVerificationBanner, VeripassPersonVerification } from '@veripass/react-sdk';

<VeripassPersonVerificationBanner locale="es" organization="Acme" continueUrl="/verify/phone" onEvent={track} />;

<VeripassPersonVerification isOpen={isOpen} onClose={close} locale="es" continueUrl="/verify/phone" onFinished={refresh} />;
```

## Props

Every component of the family takes:

| Prop                    | What it does                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| `locale`                | `en` (default) or `es`. A regional tag falls to its base, then to `en`                            |
| `ui.theme`              | `ui.theme.brandPrimary` is the accent of the host; the default is `#101C42`                       |
| `ui.copy`               | Has the shape of `PERSON_VERIFICATION_COPY.en`; a key the SDK does not know is ignored            |
| `apiKey`, `environment` | Passed to the services, as in the rest of the SDK                                                 |
| `services`              | Stand-ins for the service classes (see "Stand-ins"). Stories and tests use it; a product does not |
| `onEvent(event)`        | `{ action, namespace: 'veripass', payload, error: null }` at each step that ends (see "Events")   |

The pieces that capture also take `media` (a stand-in of the camera, the microphone and the files),
`poseDetector` and `holdMilliseconds` (see "The face"). The pieces that can end in a link take
`continueUrl` and `pollMilliseconds` (see "The step on a phone").

| Component                            | Its own props                                                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VeripassPersonVerification`         | `isOpen` (leave it out to draw it in the page), `onClose`, `onFinished({ level, isVerified })`, `proof` (`{ guard }` of a host that already has a "Confirm it is you")    |
| Card, banner, button                 | Everything the assistant takes: they open it. The banner also takes `organization` and `hidesVerified`; the button `disabled` and `why`                                   |
| `VeripassPersonVerificationSeal`     | `level` or `entity` (a record with `verification_level` or `is_verified`), `label`, `className`                                                                           |
| `VeripassPersonVerificationRecord`   | `entity`, `level`, `sx`, and what the assistant takes                                                                                                                     |
| `VeripassPersonVerificationData`     | `onSaved(status)`                                                                                                                                                         |
| `VeripassPersonVerificationDocument` | `onRead(status)`                                                                                                                                                          |
| `VeripassFaceCapture`                | `onDone()`: the button after the face was enrolled                                                                                                                        |
| `VeripassPersonVerificationHandoff`  | `continueUrl`, `pollMilliseconds`, `onContinue()`                                                                                                                         |
| `VeripassPersonVerificationPhone`    | `token` (only for a host that reads the address itself; by default the page reads the fragment)                                                                           |
| `VeripassVoiceEnrolment`             | `isOpen`, `onClose`                                                                                                                                                       |
| `VeripassBiometricChallenge`         | `isOpen`, `modality` (`face` or `voice`), `reason`, `onPassed({ challengeId, modality })`, `onCancel`, `onUseOther`, `onSkip`                                             |
| `VeripassSignaturePad`               | `isOpen`, `documentName`, `onUse({ strokes })`, `onClose`                                                                                                                 |
| `VeripassSecurityBiometrics`         | `onChanged({ modality, change })` with `change` `enrolled` or `erased`. Its texts are overridden in `ui.copy.biometrics`; those of the captures in `ui.copy.verification` |

A dialog keeps one size on every step (560 by 660 the assistant, 480 by 580 the challenge, 560 by
520 the voice, 560 by 460 the signature); what does not fit scrolls inside. A click outside does
not close it, so a capture is not lost by accident. Closed, a dialog mounts nothing: it asks no
service and holds no camera.

## Events

| `action`                                | `payload`                    | When                                                  |
| --------------------------------------- | ---------------------------- | ----------------------------------------------------- |
| `person-verification::started`          | none                         | The person leaves the first screen                    |
| `person-verification::data-saved`       | none                         | The data was saved                                    |
| `person-verification::document-read`    | none                         | The document was read and the person continued        |
| `person-verification::face-enrolled`    | none                         | The service accepted the frames of the face           |
| `person-verification::voice-enrolled`   | none                         | The service accepted the three recordings             |
| `person-verification::handoff-created`  | none                         | A link for a phone exists                             |
| `person-verification::handoff-finished` | none                         | The phone finished the step                           |
| `person-verification::submitted`        | `{ level, is_verified }`     | The case was sent and decided                         |
| `person-verification::closed`           | none                         | The person left the assistant (a button or the cross) |
| `person-verification::challenge-passed` | `{ challenge_id, modality }` | A challenge was passed                                |
| `person-verification::challenge-failed` | `{ modality }`               | A challenge ran out of tries                          |
| `person-verification::request-dismissed` | `{ id, organization_id }`   | The person put away what an organization asked        |

No event carries the data of the person, a picture, a recording, the secret of a link or its pass.

## The assistant

| Step     | Reads                                                                    | Changes                                                                              |
| -------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Any      | `GET /identity/verification/person/mine`, `GET /identity/biometric/mine` | none                                                                                 |
| Data     | `GET /identity/verification/person/country-packs`                        | `PATCH /identity/verification/person`                                                |
| Document | none                                                                     | `POST /identity/verification/person/document`                                        |
| Face     | none                                                                     | `POST /identity/biometric/enrolment` (recent proof), `POST /identity/biometric/face` |
| Result   | none                                                                     | `POST /identity/verification/person/submit`                                          |

The services are `IdentityPersonVerificationService` and `IdentityBiometricService`.

- **It opens where the person left it.** Somebody who never started sees what it takes; somebody
  with one step left is told so ("Falta un paso") and taken to it; a verified person sees the
  result. The rules are `entryViewOf` and `nextViewOf`.
- **Every field that chooses from a list is an autocomplete** (country, type of document). The type
  is disabled until there is a country and says why.
- **What is wrong with a field is said under the field.** The form is checked before it is sent
  (`validateData`: required, the format of the number of that country, a real date, the minimum
  age); what the service finds after that comes back to the same fields (`dataProblemsOf`). A
  document a verified person already holds is not a field error: it is said above the form.
- **The document**: each side with the camera of the device or a file. A file over 20 MB or that is
  not a picture is refused before it is opened; a picture is scaled to 1600 px and compressed until
  it weighs under 1.5 MB, and nothing heavier than that leaves the browser (`fitsSample`). A
  passport has one side. Reading needs the consent ticked; "Continue" stays in its place, disabled,
  and says why.
- **What the service answers to a document**: read; does not match (the screen says which of the
  number, the names and the date differ, showing only the last four characters of each number);
  not readable, of another kind, altered or expired (back to the capture with the reason); 409
  (documents are not read here); 503 (the engine did not answer: try again later).
- **Honest end states.** "Tu identidad quedó verificada" only when the service answers the level
  `verified`. Where documents are not read or faces are not enrolled (`is_offered` false, a 409 or
  a face step that says it is not offered), the steps that depend on them are skipped, the case is
  sent with the data alone and the result is "Tu cuenta quedó identificada", with what is missing
  and why. A case left one step short says so and offers the step.

## The face

`useFaceCapture` opens the camera with `getUserMedia`, asks for a challenge and takes one frame per
position, in the order of the challenge (`center` first, then the four sides shuffled by the
service). Each frame is a JPEG of at most 640 px under 300 KB.

**There is no model of poses in the SDK, and nothing is downloaded.** The legacy capture loaded a
MediaPipe model from a CDN; that is gone. Each position is asked in words, held for
`holdMilliseconds` (2400 by default) while the ring fills, and its frame is taken; the service
judges the frames. A host that has a model hands it:

```js
poseDetector = async ({ video, position }) => ({ progress, faces, isFar });
```

`progress` goes from 0 to 1 toward the position asked; the ring follows it and the frame is taken
when it reaches 1. `faces` over 1 shows "Solo debe verse una persona" and `isFar` shows "Acércate
un poco": those two helps exist only with a `poseDetector`. "Hay poca luz" needs no model: it comes
from the brightness of the pixels of the frame (`luminanceOf`, `isTooDark`). A help stops the ring;
the time of the challenge goes on.

| State              | What the screen says                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Before             | What to expect, the consent, "Empezar" disabled until it is ticked                         |
| Capturing          | The position asked, the help if any, the time left                                         |
| Checking           | "Revisando"                                                                                |
| Passed             | "Rostro registrado"                                                                        |
| Failed, tries left | The reason the service gave and how many tries are left; another try on the same challenge |
| Out of tries       | "No pudimos registrar tu rostro": what was saved, and that the account stays identified    |
| Expired            | "Se acabó el tiempo": a new challenge                                                      |
| No camera          | "Este dispositivo no tiene cámara", with the link for a phone                              |
| Permission denied  | "No tenemos permiso para usar la cámara", how to allow it, and the link for a phone        |
| Not offered here   | Said as it is; the assistant goes on without the face                                      |

The camera is opened before the challenge is asked: without a camera no challenge is spent and
nobody is asked to prove who they are. The camera is released when the capture ends, is cancelled
or is unmounted.

## The step on a phone

For a device without a camera, or where the browser blocked it.

1. `POST /identity/verification/person/handoff` `{ step: 'face' }` (recent proof) answers
   `{ id, token, url, expires_at }`.
2. The first device shows the link as a code and as a text with "Copy". The address is `url` when
   the service answers one; otherwise `<continueUrl>#<token>`, with `continueUrl` a page of the
   host (an address or a path of the same site). Without either, the screen says the product has
   no page for a phone and the link is taken back at once.
3. It asks `GET …/handoff?search=<id>` every `pollMilliseconds` (3000 by default): waiting, opened
   ("Continúa en tu teléfono", with the device), finished ("Listo, seguimos aquí"), cancelled or
   expired. "Cancelar el enlace" and "Atrás" call `DELETE …/handoff`; "Crear otro enlace" cancels
   and creates.
4. The page of the phone is `VeripassPersonVerificationPhone`, mounted by the host on the route it
   gave as `continueUrl`, outside any guard that asks for a session:

```jsx
<Route path="/verify/phone" element={<VeripassPersonVerificationPhone locale="es" />} />
```

It reads the secret from the fragment, removes it from the address bar, and exchanges it once
(`POST …/handoff/open` `{ token }`) for a pass and how far the person got. With the pass it runs
the face step only (`POST …/handoff/enrolment`, `POST …/handoff/face`). A link that was used or
expired says so (410) and sends the person back to the first device.

**What the SDK keeps about the secret and the pass:**

- The secret travels in the fragment of the address, which a browser never sends to a server. It is
  never put in a query string (`handoffLinkOf`; tested).
- The secret and the pass live in the memory of their hook, in a ref. They are never written to
  `localStorage` or `sessionStorage`, never logged and never sent in an event.
- The three public calls go through a quiet request of the service class that logs nothing.
- The secret is dropped once it was exchanged; the pass once the face was enrolled or the link was
  gone.

## The voice

`useVoiceCapture` opens the microphone, asks for a challenge (three phrases to enrol, one to
confirm) and records each phrase, at most 12 seconds. The wave is drawn from an `AnalyserNode`
while the person speaks. A browser without Web Audio (`AudioContext`) is told as a device without a
microphone. After a failure with tries left the phrases are said again from the first; the reasons
of the service (`quality`, `phrase`, `different_voices`, `replayed`, `synthetic`) each have their
sentence. A recording in which nothing was heard is not sent: it says "We did not hear anything"
(`silent`) and the next tap on "Record again" tries again.

### What is sent: WAV, 16 kHz, mono, 16-bit

Each recording in `recordings` of `completeVoice` is the base64 of a WAV file (`audio/wav`): RIFF,
one channel, 16 000 Hz, 16-bit PCM little-endian, a 44-byte header and nothing after the data. It
is what the inference service reads (`bsh.veripass.inference.svc`, `docs/contract.md` and
`engines/onnx/audio.js` there): it decodes no compressed audio, so the WebM/Opus of Chrome or the
MP4/AAC of Safari that `MediaRecorder` made before were answered 503. It is recorded with the
browser's own Web Audio, no library, the same in Chrome, Edge, Firefox and Safari:

- One `AudioContext` per open microphone (`shared/voice-recorder.js`), made inside the tap that opens
  the microphone and resumed there (Safari only lets a context run when it starts in a gesture),
  and resumed again on each "Record". The recorder and the meter of the wave hang from the same
  `MediaStreamAudioSourceNode`. Closing the microphone (accepted, out of tries, cancel, voices not
  offered, unmount) stops the tracks and closes the context.
- The samples are taken at the rate of the context (44.1 or 48 kHz) by an `AudioWorklet`, averaged
  to one channel, passed through a windowed-sinc low-pass below 8 kHz and resampled to 16 kHz
  (no sample is just dropped, so nothing above 8 kHz folds into the voice), then written as WAV.
  The pure part (`downmixToMono`, `resampleTo`, `encodeWav`, `voiceWavOf`) is
  `shared/voice-recording.js`, tested in Node.
- **Content-Security-Policy.** The worklet module is a Blob URL made by the SDK: nothing is
  fetched. A host with a CSP lets it load with `blob:` in `script-src` (worklets follow
  `script-src`, not `worker-src`). Without it, or in a browser without `AudioWorklet`, the SDK takes
  the same samples with a `ScriptProcessorNode` on the main thread: same WAV, the console shows the
  refused script and the deprecation warning. The microphone itself needs the page to be allowed to
  use it (`Permissions-Policy: microphone=(self)` or no policy) and HTTPS.
- Weight: 32 000 bytes a second plus 44. The 12 seconds of a phrase are 384 044 bytes; 18 seconds
  are 576 044 bytes (562.5 KB), under the 600 KB (614 400 bytes) the service takes per recording.

The enrolment asks for the consent before the first phrase and for a recent proof when the service
wants one.

## Confirming a delicate action

`VeripassBiometricChallenge` asks for a challenge (`POST /identity/biometric/challenge`), runs the
capture of its modality and calls `onPassed({ challengeId, modality })`. The host sends that
`challengeId` with the action it protects; the service is the one that knows the challenge was
passed. A face challenge offers "Usar otro método" (`onUseOther`) and "Cancelar" (`onCancel`); a
voice challenge is an extra signal and offers "Omitir" (`onSkip`). 409 (nothing enrolled, or not
offered here) and a challenge out of tries are said as they are and leave the other method.

## The signature

`useSignaturePad` answers `strokes` as `[[x, y, t], ...]` per stroke: `x` and `y` from 0 to 1 inside
the box and `t` in whole milliseconds since the first touch, the shape the service keeps as
evidence. It follows pointer events, so it works with a finger, a pen or a mouse. `problem` says
why a drawing is not a signature yet (`empty`, `short`, `long`, by `SIGNATURE_LIMITS`); "Usar esta
firma" stays disabled with that reason. The piece is exported only: the signing of contracts was
not rewired to it.

## Rostro y voz in the security of the account

`SecurityBiometricsGroup` is mounted by `VeripassAccountSecurity` after its first group, and
`VeripassSecurityBiometrics` is the same group alone. It is drawn only when
`GET /identity/biometric/mine` answers `is_offered: true`; otherwise, and when it cannot be read,
it draws nothing. Each row says when the template was enrolled, enrols it (the face capture or the
voice enrolment, in their dialogs) and erases it (`DELETE /identity/biometric` `{ modality }`)
after a confirmation and a recent proof. Erasing the face says first that the account stops being
verified.

The panel does not hand its "Confirm it is you" to the group, so the group has its own dialog.

## When an organization asks

Who manages the verification of an organization can ask one of its people to verify their identity
(`docs/organization-verification.md`). The person sees it in `VeripassPersonVerificationCard`, above
the card: one notice per organization, "{organization} asks you to verify your identity", "You
decide. If you do, the organization will only see your level: never your documents or your face."
and "Not now".

- "Not now" puts the request away (`PATCH /identity/verification/request/` with
  `{ id, request_status: 'dismissed' }`). It does not come back until the organization asks again.
  If it could not be saved the notice stays and says so.
- A verified person is asked nothing: the notices are not drawn and the service settles the
  requests.
- The way to verify is the button of the card; the notice has no second one.
- `hidesRequests` leaves the notices out of the card.
- `usePersonVerificationRequests({ services, apiKey, environment })` answers `{ requests, busyId,
  failedId, reload, dismiss }` for a host that draws its own notice. `requests` is `[{ id, askedAt,
  organization: { id, name, logoUrl } }]`, empty while it loads and when it could not be read.

## Stand-ins

`services` takes `verificationRequestService` (`get`, `update`), `personVerificationService` (`get`, `update`, `readDocument`, `submit`,
`createHandoff`, `getHandoff`, `cancelHandoff`, `openHandoff`, `startHandoffEnrolment`,
`completeHandoffFace`), `biometricService` (`get`, `startEnrolment`, `startChallenge`,
`completeFace`, `completeVoice`, `remove`) and those of "Confirm it is you" (see
`docs/account-security.md`). Each answers the envelope of the SDK
(`{ success, status, result, transport }`). Any that is left out is the real class.

`media` takes `openCamera({ facing })`, `openMicrophone()`, `attach(video, stream)`,
`release(stream)`, `grabFrame(video, { maxSide, maxBytes })`, `brightnessOf(video)`,
`imageOfFile(file, { maxSide, maxBytes })`, `record(stream)` and `listen(stream, onLevel)`. The
default is `browserMedia` (`shared/media.js`), the only place of the family that touches
`navigator.mediaDevices`. A stand-in's `record(stream).stop()` answers the base64 of a WAV as above,
or `''` when nothing was heard.

## The names that were already exported

Every name `src/index.js` exported before keeps working with the props hosts pass today.

| Name                                     | What it is now                                                                                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VeripassUserVerificationStatus`         | `VeripassPersonVerificationRecord` for `entity`. The button is enabled only on the record of the signed-in person                                              |
| `VeripassUserVerifiedBanner`             | The same notice at the level `verified`                                                                                                                        |
| `VeripassUserNotVerifiedBanner`          | The same notice at the level of the record, never `verified`                                                                                                   |
| `VeripassUserVerifyButton`               | With `style="chip"` or `isVerified`: the seal, which opens nothing. Otherwise the button that opens the assistant for the signed-in person                     |
| `VeripassQuickUserBiometrics`            | The assistant in the page for the signed-in person. For another record (an organization) it says that only the person of the account can verify their identity |
| `VeripassQuickUserBiometricsSelfie`      | `VeripassFaceCapture`. It no longer loads MediaPipe nor a model from a CDN                                                                                     |
| `VeripassQuickUserBiometricsVoice`       | `VeripassVoiceEnrolment` in the page                                                                                                                           |
| `UserQuickBiometricsSignature`           | `VeripassSignaturePad`                                                                                                                                         |
| `VeripassQuickUserBiometricsFingerprint` | A notice: a fingerprint is not enrolled from a browser                                                                                                         |
| `VeripassQuickUserBiometricsIdDocument`  | Unchanged                                                                                                                                                      |
| `VeripassQuickUserKyc`                   | Unchanged                                                                                                                                                      |

## What is real and what is pending

Real in the SDK:

- The assistant, its four steps, the status pieces, the link for a phone and its page, the voice,
  the challenge, the signature and the group of the account, in `en` and `es`.
- The checks before anything is sent: the form, the weight of every picture, frame and recording.
- The hand-off calls in `IdentityPersonVerificationService`.

Pending:

- **A model of poses.** Without a `poseDetector` the ring fills with time, not with the movement
  of the head, and the helps "Acércate un poco" and "Solo debe verse una persona" never show.
- **The fingerprint** has no capture: a browser cannot read one.
- **The signing of contracts** still uses its own pad.
- **The organization hosts** that mounted `VeripassQuickUserBiometrics` with an organization as
  `entity` now see the notice of another person: they belong to the verification of organizations.
- The dependencies `@mediapipe/*` and `@tensorflow/tfjs` were removed from `package.json` on 2026-12-18: nothing imported them. A model of poses, when one is chosen, is served from our own files and enters as a decision of its own.
- `src/index.js` and `README.md` do not name the new pieces yet.

## Exports

Everything below is exported from `src/index.js`. The names of the rules are exported with a
prefix, because the verification of organizations already exports
`VERIPASS_VERIFICATION_EVENTS`: `PERSON_VERIFICATION_LEVELS`, `PERSON_VERIFICATION_PARTS`,
`PERSON_VERIFICATION_EVENTS`, `BIOMETRIC_MODALITIES`, `PERSON_VERIFICATION_SAMPLE_LIMITS`,
`SIGNATURE_LIMITS` and `handoffLinkOf`, beside every component and hook of "What a product mounts",
`FaceCaptureStage`, `VoiceCaptureStage`, `SignaturePad`, `FACE_PHASES`, `VOICE_PHASES`,
`HANDOFF_PHASES` and the two copy modules.

## Tests and stories

- `tests/person-verification-flow.test.js`: the readers of the answers, the parts and the screens,
  the form, the outcomes of a document, the limits of weight, the challenges, the ring, the wave,
  the link (fragment, never the query string), the signature and the events.
- `tests/voice-recording.test.js`: the WAV header byte by byte, the 16-bit values and their clamping,
  the downmix, the length after resampling from 48 and 44.1 kHz, a 1 kHz and a 3.4 kHz sine kept at
  their frequency and level, an 11 kHz sine removed instead of folded, and that 18 seconds fit the
  600 KB of the service.
- `tests/person-verification-copy.test.js`: the same keys and placeholders in both languages, no
  empty sentence, no "·", the fall of a locale, the overrides of a host, and that every sentence a
  screen asks for exists.
- `src/stories/identity/person-verification/`: a stand-in service
  (`verificationServicesOf(scenario)`) and stand-in devices (`storyMediaOf(devices)`), with a
  `play` function per state of the boards, at 1140 px and at 375 px. The stand-in microphone
  records a short WAV and the stand-in service answers 503 to any recording that is not a WAV, as
  the inference service does; `devices: { microphone: 'silent' }` records nothing
  (`VeripassVoiceEnrolment` / `NothingHeard`).

Run the tests with `node --test tests/`.

## Not verified

- The four stories of what an organization asks (two organizations and putting one away, a request
  that could not be put away, a verified person, the phone) ran in Storybook on 2026-12-19 with a
  stand-in service, with the other 18 of `Status`. Not run against a backend.
- The 117 stories ran in Storybook on 2026-12-18 and pass, with a stand-in service, camera and
  microphone. Nine of them were looked at by eye against the boards, at 1140 and 375 px: the
  assistant (document, face, link to the phone, result), the card, the account panel and the
  phone page. The other stories were not looked at.
- No real camera, microphone or pointer was used; the stories run against the stand-ins.
- The WAV recorder (2026-12-20) ran in Chromium only: with an oscillator as microphone (worklet,
  and `ScriptProcessorNode` under a CSP without `blob:`; a 700 Hz tone came out at 700 Hz, 16 kHz
  mono, the context closed after release; 18 s gave 575 362 bytes) and with the fake microphone of
  headless Chrome through `browserMedia` (`getUserMedia`, WAV, tracks ended and context closed on
  release). A WAV it writes was read by `decodeAudio` of the inference service. Not run in Firefox
  or Safari, not with a real microphone, and not against the backend: the start of the context
  outside a tap in Safari (the challenge records as soon as it opens) is the open point.
- Nothing was run against the backend. The shapes of the answers come from the contract; the
  routes of the link to the phone exist in the backend with their own tests
  (`tests/security/person-verification-handoff.test.js`), and the two sides have not met.
- A check of focus (`toHaveFocus`) cannot be trusted in a preview that runs in the background.
