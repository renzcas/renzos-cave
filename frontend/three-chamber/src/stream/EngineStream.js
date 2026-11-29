export class EngineStream {
  constructor() {
    this.packet = {
      tick: 0,
      worldId: 'unknown',
      generatedAt: null,
      stress: 0,
      heat: 0,
      resonance: 0,
      archetype: 'none',
      world: {
        nodes: [],
      },
      portals: [],
      signals: [],
    };

    this.ws = null;
    this.pollTimer = null;
  }

  connect(url) {
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('EngineStream connected');
    };

    this.ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        this.packet = { ...this.packet, ...data };
      } catch (e) {
        console.error('Bad packet:', e);
      }
    };

    this.ws.onerror = (err) => {
      console.error('EngineStream error:', err);
    };
  }

  startPolling(endpoint = '/api/telemetry/v1/latest', intervalMs = 250) {
    if (this.pollTimer) clearInterval(this.pollTimer);

    const poll = async () => {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (!res.ok) return;
        const snap = await res.json();
        this.packet = { ...this.packet, ...snap };
      } catch (err) {
        console.error('Telemetry poll failed:', err);
      }
    };

    poll();
    this.pollTimer = setInterval(poll, intervalMs);
  }

  read() {
    return this.packet;
  }
}
