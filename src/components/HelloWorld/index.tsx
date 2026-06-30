import React, { useEffect, useRef } from 'react'
import { type FC } from 'react'
import { Retool } from '@tryretool/custom-component-support'

export const SyncBridge: FC = () => {
    const [channelName] = Retool.useStateString({ name: "channelName" });
  const [senderId] = Retool.useStateString({ name: "senderId" });

  const [outgoing, setOutgoing] = Retool.useStateString({ name: "outgoing" });
  const [incoming, setIncoming] = Retool.useStateString({ name: "incoming" });
  const [status, setStatus] = Retool.useStateString({ name: "status" });

  const bcRef = useRef<BroadcastChannel | null>(null);

  // Subscribe
  useEffect(() => {
    if (!channelName) return;

    const bc = new BroadcastChannel(channelName);
    bcRef.current = bc;
    setStatus("connected");

    bc.onmessage = (evt) => {
      // evt.data can be object; we stringify for Retool consistency
      setIncoming(JSON.stringify(evt.data));
    };

    return () => {
      bc.close();
      bcRef.current = null;
      setStatus("disconnected");
    };
  }, [channelName, setIncoming, setStatus]);

  // Publish
  useEffect(() => {
    if (!outgoing) return;
    const bc = bcRef.current;
    if (!bc) return;

    // outgoing is a string; parse & send as object (optional)
    try {
      bc.postMessage(JSON.parse(outgoing));
    } catch {
      bc.postMessage({ raw: outgoing, senderId });
    }

    setOutgoing("");
  }, [outgoing, senderId, setOutgoing]);

  return null;
}



