import { useEffect, useRef, useState } from "react";
import { Check, Copy, RefreshCw, Send } from "lucide-react";
import NavbarSection from "../Components/NavbarSection";
import FooterSection from "../Components/FooterSection";
import { prefersReducedMotion } from "../hooks";

const CONTACT_EMAIL = "grprem75@gmail.com";
const topics = ["General question", "Suggest a place", "Report wrong information", "Work together", "Something else"];
const POSTCARD_PHOTO = "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80";
const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function Postcard({ name, topic, message, flipped, sending }) {
  const card = useRef();

  const tilt = (event) => {
    if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.current.style.setProperty("--tilt-x", `${(-y * 14).toFixed(2)}deg`);
    card.current.style.setProperty("--tilt-y", `${(x * 14).toFixed(2)}deg`);
  };
  const settle = () => {
    card.current.style.removeProperty("--tilt-x");
    card.current.style.removeProperty("--tilt-y");
  };

  return (
    <div className="postcard-space" onPointerMove={tilt} onPointerLeave={settle} aria-hidden="true">
      <div className={`postcard${flipped ? " is-flipped" : ""}${sending ? " is-sending" : ""}`} ref={card}>
        <div className="postcard-back">
          <div className="postcard-note">
            <p>{message || "Your message appears here as you write."}</p>
            <span>{name && `– ${name}`}</span>
          </div>
          <div className="postcard-side">
            <div className="postcard-stamp"><img src={POSTCARD_PHOTO} alt="" /></div>
            <div className="postcard-mark">{today}</div>
            <ul><li>ExplorePlace</li><li>Udaipur, Rajasthan</li><li>{topic}</li></ul>
          </div>
        </div>
        <div className="postcard-front"><img src={POSTCARD_PHOTO} alt="" /><span>Greetings from Jaipur</span></div>
      </div>
    </div>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: "", topic: topics[0], message: "" });
  const [flipped, setFlipped] = useState(false);
  const [sending, setSending] = useState(false);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    if (!sending) return undefined;
    const timer = setTimeout(() => setSending(false), 1500);
    return () => clearTimeout(timer);
  }, [sending]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFlipped(false);
  };

  // The site has no server, so the visitor's own email app sends the message.
  const handleSubmit = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent(`ExplorePlace: ${form.topic}`);
    const body = encodeURIComponent(`${form.message}\n\n${form.name}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setFlipped(false);
    setSending(true);
    setOpened(true);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
    } catch {
      window.prompt("Copy this address:", CONTACT_EMAIL);
    }
  };

  return (
    <>
      <NavbarSection />
      <main className="contact">
        <div className="contact-card">
          <div className="page-head">
            <h1>Send a postcard</h1>
            <p>Know a place that is missing, found something wrong, or want to work together? Write a few lines.</p>
          </div>
          <Postcard {...form} flipped={flipped} sending={sending} />
          <button type="button" className="button-quiet" onClick={() => setFlipped((current) => !current)}>
            <RefreshCw size={16} /> Turn the card over
          </button>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          <label>Your name<input required name="name" autoComplete="name" value={form.name} onChange={update} /></label>
          <label>
            Topic
            <select name="topic" value={form.topic} onChange={update}>
              {topics.map((topic) => <option key={topic}>{topic}</option>)}
            </select>
          </label>
          <label>Message<textarea required name="message" rows="7" value={form.message} onChange={update} /></label>
          <button type="submit" className="button-primary">Open in my email app <Send size={17} /></button>
          <p aria-live="polite">
            {opened
              ? "Your email app should be open with the message ready. Press send there to finish."
              : "Your email app opens with this message filled in."}
          </p>
          <div className="contact-direct">
            <span>No email app on this device?</span>
            <button type="button" className="button-quiet" onClick={copyEmail}>
              {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? "Address copied" : "Copy email address"}
            </button>
          </div>
        </form>
      </main>
      <FooterSection />
    </>
  );
}

export default Contact;
