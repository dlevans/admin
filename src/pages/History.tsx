import { useSearchParams } from "react-router-dom";
import { Channel } from "../api";
import MessageHistory from "../components/MessageHistory";

const FILTERS: { value: Channel | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "push", label: "Push" },
  { value: "sms", label: "Texts" },
  { value: "email", label: "Emails" },
];

export default function History() {
  // ?channel=push|sms|email, so the dashboard can link straight to one channel.
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get("channel");
  const channel = FILTERS.find((f) => f.value === fromUrl)?.value;
  const setChannel = (c: Channel | undefined) => setParams(c ? { channel: c } : {}, { replace: true });

  return (
    <div className="page">
      <h1>History</h1>
      <div className="seg inline">
        {FILTERS.map((f) => (
          <button key={f.value ?? "all"} className={channel === f.value ? "on" : ""} onClick={() => setChannel(f.value)}>
            {f.label}
          </button>
        ))}
      </div>
      <MessageHistory channel={channel} />
    </div>
  );
}
