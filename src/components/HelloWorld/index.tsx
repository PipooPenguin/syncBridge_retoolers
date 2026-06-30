import React, { useEffect, useMemo, useRef } from 'react'
import { type FC } from 'react'
import { Retool } from '@tryretool/custom-component-support'

export const SyncBridge: FC = () => {
  const [channelName] = Retool.useStateString({ name: 'channelName' })
  const [senderIdFromRetool] = Retool.useStateString({ name: 'senderId' })

  const [outgoing, setOutgoing] = Retool.useStateString({ name: 'outgoing' })
  const [, setIncoming] = Retool.useStateString({ name: 'incoming' })
  const [, setStatus] = Retool.useStateString({ name: 'status' })

  const bcRef = useRef<BroadcastChannel | null>(null)

  const fallbackSenderId = useMemo(() => {
    return Math.random().toString(36).slice(2, 6).toUpperCase()
  }, [])

  const senderId = senderIdFromRetool || fallbackSenderId

  useEffect(() => {
    if (!channelName) {
      setStatus('missing_channel_name')
      return
    }

    const bc = new BroadcastChannel(channelName)
    bcRef.current = bc
    setStatus('connected')

    bc.onmessage = (evt) => {
      const message = evt.data

      setIncoming(JSON.stringify({
        ...message,
        receivedAt: new Date().toISOString(),
      }))
    }

    bc.onerror = () => {
      setStatus('error')
    }

    return () => {
      bc.close()
      bcRef.current = null
      setStatus('disconnected')
    }
  }, [channelName, setIncoming, setStatus])

  useEffect(() => {
    if (!outgoing) return

    const bc = bcRef.current
    if (!bc) {
      setStatus('not_connected')
      return
    }

    try {
      const parsed = JSON.parse(outgoing)

      bc.postMessage({
        ...parsed,
        fromId: parsed.fromId || senderId,
        sentAt: new Date().toISOString(),
      })
    } catch {
      bc.postMessage({
        type: 'raw_message',
        raw: outgoing,
        fromId: senderId,
        sentAt: new Date().toISOString(),
      })
    }

    setOutgoing('')
  }, [outgoing, senderId, setOutgoing, setStatus])

  return null
}