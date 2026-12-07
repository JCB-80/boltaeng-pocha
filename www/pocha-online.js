(() => {
  'use strict';
  const SERVER_URL = window.POCHA_SERVER_URL || 'http://localhost:8787';
  let sessionToken = null;
  let status = 'checking'; // checking | verified | blocked | offline
  let blockReason = '';
  let serverRows = [];
  let serverMyRank = null;
  let totalPlayers = 0;

  function getStableDevicePlayerId(localId) {
    try {
      let devId = localStorage.getItem('pocha-guest-cue-v1:device-id');
      if (!devId) {
        devId = 'chef-' + Array.from(crypto.getRandomValues(new Uint32Array(2))).map(n => n.toString(16)).join('');
        localStorage.setItem('pocha-guest-cue-v1:device-id', devId);
      }
      return devId + ':' + (localId || 'default');
    } catch {
      return 'chef-' + (localId || 'default');
    }
  }

  async function ensureVerified() {
    if (sessionToken) return true;
    try {
      const chRes = await fetch(`${SERVER_URL}/api/pocha/auth/challenge`, { method: 'POST', cache: 'no-store' });
      if (!chRes.ok) throw new Error('CHALLENGE_FAILED');
      const { nonce } = await chRes.json();

      let attestation;
      if (window.PochaSecurity && typeof window.PochaSecurity.getAttestation === 'function') {
        attestation = JSON.parse(window.PochaSecurity.getAttestation(nonce));
      } else {
        attestation = {
          packageName: 'web.browser',
          certSha256: '',
          userId: -1,
          cloned: true,
          cloneReason: '비공식 브라우저/복제 환경에서는 서버에 참여할 수 없습니다.',
          nonce,
        };
      }

      const vRes = await fetch(`${SERVER_URL}/api/pocha/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attestation),
        cache: 'no-store',
      });
      const vData = await vRes.json();
      if (!vRes.ok || !vData.ok) {
        status = 'blocked';
        blockReason = vData.reason || '복제되거나 변조된 앱에서는 서버에 참여할 수 없습니다.';
        sessionToken = null;
        return false;
      }
      sessionToken = vData.sessionToken;
      status = 'verified';
      blockReason = '';
      return true;
    } catch {
      status = 'offline';
      return false;
    }
  }

  async function syncAndFetch(me, lang) {
    const ok = await ensureVerified();
    if (!ok || !sessionToken) {
      return { status, blockReason, serverRows: [], serverMyRank: null, totalPlayers: 0 };
    }
    const playerId = getStableDevicePlayerId(me.id);
    const defaultName = lang === 1 ? 'Chef' : lang === 2 ? 'シェフ' : '기본 셰프';
    const name = me.name || defaultName;
    try {
      const res = await fetch(`${SERVER_URL}/api/pocha/rank/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ playerId, name, total: me.total || 0, tier: me.tier || 0 }),
        cache: 'no-store',
      });
      if (res.status === 401 || res.status === 403) {
        sessionToken = null;
        status = 'blocked';
        return { status, blockReason, serverRows: [], serverMyRank: null, totalPlayers: 0 };
      }
      const data = await res.json();
      if (data.ok) {
        serverRows = Array.isArray(data.rows) ? data.rows : [];
        serverMyRank = data.myRank || null;
        totalPlayers = Number(data.totalPlayers || serverRows.length);
      }
    } catch {
      status = 'offline';
    }
    return { status, blockReason, serverRows, serverMyRank, totalPlayers };
  }

  window.pochaOnline = {
    syncAndFetch,
    getState: () => ({ status, blockReason, serverRows, serverMyRank, totalPlayers }),
  };
})();
