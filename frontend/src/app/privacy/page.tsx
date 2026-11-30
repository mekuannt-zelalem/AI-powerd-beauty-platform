export const metadata = { title: "Privacy · Beauty AR" };

export default function PrivacyPage() {
  return (
    <div className="page max-w-3xl">
      <h1 className="h1 mb-4">Privacy notice</h1>
      <div className="card space-y-4 p-6 text-sm leading-relaxed text-stone-700">
        <section>
          <h2 className="mb-1 font-semibold text-stone-900">Your camera stays on your device</h2>
          <p>Face detection (MediaPipe BlazeFace / Face Mesh), the AR overlays (Three.js), the face-shape classifier (TensorFlow.js) and the skin-tone estimator all run inside your browser. Camera frames and uploaded photos are not sent to our servers.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-stone-900">What is stored</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Account details: name, e-mail and a salted password hash.</li>
            <li>Saved looks: the selected products, shades and intensity – not images.</li>
            <li>Face analysis labels (face shape, skin-tone group, confidence) – only if you are logged in and press “Save”.</li>
            <li>Appointment requests you send to salons, and notifications about them.</li>
            <li>A snapshot image – only if you explicitly tick “Attach my snapshot” when saving a look.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-stone-900">Sharing</h2>
          <p>A look is only visible to others if you create a share link. You can revoke the link at any time from “My Looks”. Personal images are never published without your consent.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-stone-900">Accuracy</h2>
          <p>Rendered colors are approximations and depend on lighting and your screen. Face-shape and skin-tone results depend on lighting, camera and pose, and can be corrected manually. Recommendations are advice, not obligations.</p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-stone-900">Contact</h2>
          <p>Department of Computer Science, School of Computing and Informatics, Dilla University.</p>
        </section>
      </div>
    </div>
  );
}
