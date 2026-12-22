export function createFriendsSystem({ supabase, userId, playerUid, playerName, onDuelReady, onDuelLeft, onStartMatch, onGameMessage, isInMatch, onLeaveMatch }) {
  const $ = id => document.getElementById(id);
  let userChannel = null;
  let duelChannel = null;
  let duelRoomKey = '';
  let isHost = false;
  let acceptedFriend = null;
  let friends = [];
  const friendActionButtons = new Map();
  const acceptedDuelUids = new Set();
  let refreshTimer = null;
  let refreshInProgress = false;
  let knownInviteIds = new Set();
  let knownFriendRequestIds = new Set();
  let dismissedInviteIds = new Set();
  let activeInvitePrompt = null;
  let activePartyPrompt = null;
  let lobbyKind = 'choice', partyModeSelectionOpen = false;
  let matchStartHandled = false;
  let matchStartAcked = false;
  let matchStartRetryTimer = null;

  const status = message => { const el = $('friends-status'); if (el) el.textContent = message; };
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const removeInvitePrompt = () => { activeInvitePrompt?.remove(); activeInvitePrompt = null; };
  const removePartyPrompt = () => { activePartyPrompt?.remove(); activePartyPrompt = null; };
  const revealStartButton = () => { const button = $('friends-duel-start'); if (!button) return; if (lobbyKind === 'choice') { button.classList.add('hidden'); return; } button.classList.remove('hidden'); button.style.display = ''; button.textContent = lobbyKind === 'party' ? 'START' : 'START 1V1 MATCH'; };
  const markFriendReady = friend => { const uid = String(friend?.player_uid || ''); if (!uid) return; acceptedDuelUids.add(uid); const button = friendActionButtons.get(uid); if (button) { button.disabled = false; button.textContent = '▶'; button.setAttribute('aria-label', 'Start 1v1 with ' + (friend.player_name || 'friend')); button.title = 'Start 1v1 match'; button.classList.add('friend-start-ready'); button.onclick = () => startDuelMatch(button); } };
  const startDuelMatch = async button => { if (!duelChannel || !isHost || lobbyKind !== 'duel') return; const count = Object.keys(duelChannel.presenceState()).length; if (count < 2) { status('Waiting for your friend to finish joining…'); return; } const payload = { roomKey: duelRoomKey, mode: 'duel', ranked: false, party: false }; if (button) { button.disabled = true; button.textContent = '…'; } const roomButton = $('friends-duel-start'); if (roomButton) { roomButton.disabled = true; roomButton.textContent = 'STARTING…'; } try { await duelChannel.send({ type: 'broadcast', event: 'start', payload }); onStartMatch?.({ roomKey: duelRoomKey, friend: acceptedFriend, payload, host: true }); } catch (error) { if (button) { button.disabled = false; button.textContent = '+'; } if (roomButton) { roomButton.disabled = false; revealStartButton(); } status(error.message || 'Could not start the 1v1 match.'); } };
  const showInvitePrompt = invite => {
    if (activeInvitePrompt || dismissedInviteIds.has(invite.invite_id)) return;
    const box = document.createElement('section');
    box.className = 'match-invite-prompt';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Incoming 1v1 invitation');
    const heading = document.createElement('b'); heading.textContent = '1V1 INVITATION';
    const message = document.createElement('p'); message.textContent = (invite.player_name || 'Your friend') + ' wants you to join a 1v1. Accepting will leave your current match.';
    const actions = document.createElement('div'); actions.className = 'match-invite-actions';
    const accept = document.createElement('button'); accept.className = 'primary'; accept.textContent = 'ACCEPT';
    const reject = document.createElement('button'); reject.className = 'secondary'; reject.textContent = 'REJECT';
    accept.onclick = async () => {
      accept.disabled = true; reject.disabled = true;
      try {
        const result = await call('glow_respond_lobby_invite', { p_invite_id: invite.invite_id, p_accept: true });
        removeInvitePrompt();
        if (isInMatch?.()) await onLeaveMatch?.();
        await setDuel(result[0].room_key, false, { player_name: invite.player_name, player_uid: invite.player_uid, friend_user_id: invite.sender_user_id }, 'choice');
        await duelChannel.send({ type: 'broadcast', event: 'accepted', payload: { friend: { player_name: playerName, player_uid: playerUid } } });
        status('Joined ' + invite.player_name + '’s duel lobby. Your previous match was left.');
        await refresh();
      } catch (error) { status(error.message || 'Could not join lobby.'); accept.disabled = false; reject.disabled = false; }
    };
    reject.onclick = async () => {
      accept.disabled = true; reject.disabled = true;
      try {
        await call('glow_respond_lobby_invite', { p_invite_id: invite.invite_id, p_accept: false });
        dismissedInviteIds.add(invite.invite_id);
        removeInvitePrompt();
        status('Invitation rejected. Your current match continues.');
        await refresh();
      } catch (error) { status(error.message || 'Could not reject invitation.'); accept.disabled = false; reject.disabled = false; }
    };
    actions.append(accept, reject); box.append(heading, message, actions);
    document.body.append(box); activeInvitePrompt = box;
  };
  const showPartyInvitePrompt = invite => {
    if (activePartyPrompt || !invite?.roomKey) return;
    const box = document.createElement('section'); box.className = 'match-invite-prompt party-invite-prompt';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Incoming team invitation');
    const heading = document.createElement('b'); heading.textContent = 'TEAM INVITATION';
    const message = document.createElement('p'); message.textContent = (invite.playerName || 'Your friend') + ' wants you on their team for Battle Royale or Team Clash. Accepting will leave your current match.';
    const actions = document.createElement('div'); actions.className = 'match-invite-actions';
    const accept = document.createElement('button'); accept.className = 'primary'; accept.textContent = 'JOIN TEAM';
    const reject = document.createElement('button'); reject.className = 'secondary'; reject.textContent = 'REJECT';
    accept.onclick = async () => { accept.disabled = true; reject.disabled = true; try {
      if (isInMatch?.()) await onLeaveMatch?.();
      await setDuel(invite.roomKey, false, { player_name: invite.playerName, player_uid: invite.playerUid, friend_user_id: invite.senderUserId }, 'party');
      await duelChannel.send({ type: 'broadcast', event: 'party_accepted', payload: { friend: { player_name: playerName, player_uid: playerUid } } });
      removePartyPrompt(); status('Joined ' + (invite.playerName || 'your friend') + '’s team lobby. The leader will choose the mode and start.');
    } catch (error) { status(error.message || 'Could not join team lobby.'); accept.disabled = false; reject.disabled = false; } };
    reject.onclick = () => { removePartyPrompt(); status('Team invitation rejected. Your current match continues.'); };
    actions.append(accept, reject); box.append(heading, message, actions); document.body.append(box); activePartyPrompt = box;
  };
  const call = async (name, args = {}) => {
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw error;
    return data;
  };
  const broadcastUser = async (targetId, event, payload) => {
    const channel = supabase.channel('glow-user:' + targetId, { config: { broadcast: { self: false } } });
    await new Promise((resolve, reject) => {
      channel.subscribe(state => {
        if (state === 'SUBSCRIBED') resolve();
        if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') reject(new Error('Could not notify that player. Try again.'));
      });
    });
    await channel.send({ type: 'broadcast', event, payload });
    await supabase.removeChannel(channel);
  };
  const setDuel = async (roomKey, host, friend, kind = 'duel') => {
    lobbyKind = kind === 'party' ? 'party' : kind === 'duel' ? 'duel' : 'choice';
    partyModeSelectionOpen = false;
    if (duelChannel) await supabase.removeChannel(duelChannel);
    duelRoomKey = roomKey;
    isHost = host;
    matchStartHandled = false;
    matchStartAcked = false;
    if (matchStartRetryTimer) clearInterval(matchStartRetryTimer);
    matchStartRetryTimer = null;
    acceptedFriend = friend || acceptedFriend;
    duelChannel = supabase.channel('glow-duel:' + roomKey, {
      config: { broadcast: { self: false }, presence: { key: userId } }
    });
    duelChannel
      .on('broadcast', { event: 'accepted' }, ({ payload }) => {
        acceptedFriend = payload?.friend || acceptedFriend; revealStartButton(); markFriendReady(acceptedFriend);
        status((acceptedFriend?.player_name || 'Your friend') + ' accepted. Tap + to start the 1v1 match.');
      })
      .on('broadcast', { event: 'lobby_mode' }, ({ payload }) => {
        if (!['duel','party'].includes(payload?.mode)) return;
        lobbyKind = payload.mode; partyModeSelectionOpen = false;
        $('friends-play-choice')?.classList.add('hidden');
        $('friends-party-controls')?.classList.toggle('hidden', payload.mode !== 'party');
        const heading = $('friends-duel-room')?.querySelector('.friends-section-head b');
        if (heading) heading.textContent = payload.mode === 'party' ? 'TEAM PARTY LOBBY · UP TO 4 PLAYERS' : 'PRIVATE 1V1 LOBBY';
        if (payload.mode === 'party') revealStartButton();
        status(payload.mode === 'party' ? 'Team mode selected. Choose a mode and start.' : '1v1 selected. Starting match…');
      })
      .on('broadcast', { event: 'party_accepted' }, ({ payload }) => {
        acceptedFriend = payload?.friend || acceptedFriend; revealStartButton();
        status((acceptedFriend?.player_name || 'Your friend') + ' joined your team. Choose a mode and start when ready.');
      })
      .on('broadcast', { event: 'start' }, async ({ payload }) => {
        if (matchStartHandled || (payload?.roomKey && payload.roomKey !== duelRoomKey)) return;
        matchStartHandled = true;
        status('Opponent found! Loading battlefield…');
        onStartMatch?.({ roomKey, friend: acceptedFriend, payload, host: isHost });
        try { await duelChannel.send({ type: 'broadcast', event: 'start_ack', payload: { roomKey } }); } catch (error) { console.warn('Match start acknowledgement failed:', error); }
      })
      .on('broadcast', { event: 'start_ack' }, () => {
        matchStartAcked = true;
        if (matchStartRetryTimer) clearInterval(matchStartRetryTimer);
        matchStartRetryTimer = null;
      })
      .on('broadcast', { event: 'game' }, ({ payload }) => onGameMessage?.(payload))
      .on('presence', { event: 'sync' }, () => {
        const count = Object.keys(duelChannel.presenceState()).length;
        const label = $('friends-duel-status');
        if (label) label.textContent = 'PLAYERS CONNECTED: ' + count + (lobbyKind === 'party' ? '/4' : '/2');
        if (lobbyKind === 'party' && count >= 4) status('Team lobby full (4/4). You can choose the mode and start.');
        if (count >= 2 && isHost && lobbyKind !== 'choice') revealStartButton();
        if (count >= 2 && lobbyKind === 'choice') { $('friends-play-choice')?.classList.remove('hidden'); status('Friend connected. Choose 1v1 or team play.'); }
      });
    await new Promise((resolve, reject) => {
      duelChannel.subscribe(async state => {
        if (state === 'SUBSCRIBED') {
          await duelChannel.track({ uid: playerUid, name: playerName, joined_at: new Date().toISOString() });
          resolve();
        } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') reject(new Error('Could not connect to the duel lobby.'));
      });
    });
    onDuelReady?.({ channel: duelChannel, roomKey, isHost, friend: acceptedFriend });
    $('friends-duel-room')?.classList.remove('hidden');
    $('friends-duel-start')?.classList.add('hidden'); // Start hidden until another player is confirmed.
    $('friends-party-controls')?.classList.add('hidden');
    $('friends-play-choice')?.classList.toggle('hidden', lobbyKind !== 'choice');
    // Presence can sync before the UI is mounted. Re-check after mounting so
    // an early join event cannot leave the host's start button hidden.
    if (lobbyKind !== 'choice' && isHost && Object.keys(duelChannel.presenceState()).length >= 2) revealStartButton();
    const roomHeading = $('friends-duel-room')?.querySelector('.friends-section-head b');
    if (roomHeading) roomHeading.textContent = lobbyKind === 'party' ? 'TEAM PARTY LOBBY · UP TO 4 PLAYERS' : 'PRIVATE 1V1 LOBBY';
    const startButton = $('friends-duel-start');
    if (startButton) startButton.textContent = lobbyKind === 'party' ? 'START' : 'START 1V1 MATCH';
    const code = $('friends-duel-code'); if (code) code.textContent = roomKey.slice(0, 8).toUpperCase();
    const label = $('friends-duel-status'); if (label) label.textContent = 'Waiting for your friend…';
  };
  async function sendPartyInvite(friend) {
    if (!friend?.friend_user_id) throw new Error('Could not identify this friend.');
    let roomKey = duelRoomKey;
    const isExistingHostParty = !!duelChannel && isHost && lobbyKind === 'party';
    if (!isExistingHostParty) {
      roomKey = crypto.randomUUID();
      await setDuel(roomKey, true, friend, 'party');
    } else {
      const count = Object.keys(duelChannel.presenceState()).length;
      if (count >= 4) throw new Error('Your team lobby is full. Maximum team size is 4 players.');
    }
    await broadcastUser(friend.friend_user_id, 'party_invite', { roomKey, playerName, playerUid, senderUserId: userId });
  }

  let queueChannel = null, queueMode = '', queueRanked = false, queuePairing = false;
  const cancelMatchmaking = async () => {
    queuePairing = false;
    if (queueChannel) await supabase.removeChannel(queueChannel);
    queueChannel = null; queueMode = '';
  };
  const findMatch = async (mode, ranked = false) => {
    await cancelMatchmaking();
    if (duelChannel) await leaveDuel();
    queueMode = mode; queueRanked = !!ranked; queuePairing = false;
    const topic = 'glow-match:' + mode + ':' + (ranked ? 'ranked' : 'casual');
    const channel = supabase.channel(topic, { config: { presence: { key: userId } } });
    queueChannel = channel;
    const tryPair = async () => {
      if (queuePairing || queueChannel !== channel) return;
      const members = Object.entries(channel.presenceState()).flatMap(([key, rows]) => (rows || []).map(row => ({ id: key, ...row })));
      const unique = [...new Map(members.map(member => [member.id, member])).values()].sort((a,b) => a.id.localeCompare(b.id));
      if (unique.length < 2) { status('Searching ' + mode.toUpperCase() + ' ' + (ranked ? 'RANKED' : 'CASUAL') + ' — waiting for another player…'); return; }
      const pair = unique.slice(0,2);
      if (!pair.some(member => member.id === userId)) return;
      queuePairing = true;
      const host = pair[0].id === userId;
      const opponent = pair.find(member => member.id !== userId);
      const roomKey = 'mm-' + mode + '-' + (ranked ? 'r' : 'c') + '-' + pair.map(member => member.id.replace(/-/g,'').slice(0,12)).join('-');
      try {
        await supabase.removeChannel(channel); if (queueChannel === channel) queueChannel = null;
        await setDuel(roomKey, host, { player_name: opponent?.name || 'Online Runner', player_uid: opponent?.uid || '' });
        status('Opponent found! Preparing your match…');
        if (host) {
          // Retry the start signal until the guest confirms receipt. This avoids
          // leaving either player on the matchmaking/cancel screen when the
          // guest's duel channel subscribes slightly later.
          let attempts = 0;
          const sendStart = async () => {
            if (!duelChannel || matchStartAcked || attempts >= 12) {
              if (matchStartRetryTimer) clearInterval(matchStartRetryTimer);
              matchStartRetryTimer = null;
              return;
            }
            attempts++;
            try { await duelChannel.send({ type: 'broadcast', event: 'start', payload: { roomKey, mode, ranked } }); }
            catch (error) { console.warn('Match start signal retry:', error); }
          };
          await sendStart();
          if (!matchStartHandled) matchStartRetryTimer = setInterval(sendStart, 500);
          matchStartHandled = true;
          onStartMatch?.({ roomKey, friend: acceptedFriend, payload: { roomKey, mode, ranked }, host: true });
        }
      } catch (error) { queuePairing = false; status(error.message || 'Could not connect to your opponent.'); }
    };
    channel.on('presence', { event: 'sync' }, tryPair).on('presence', { event: 'join' }, tryPair);
    await new Promise((resolve, reject) => channel.subscribe(async state => {
      if (state === 'SUBSCRIBED') {
        await channel.track({ uid: playerUid, name: playerName, mode, ranked, joined_at: new Date().toISOString() });
        status('Searching ' + mode.toUpperCase() + ' ' + (ranked ? 'RANKED' : 'CASUAL') + ' for an online player…');
        resolve();
      } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') reject(new Error('Matchmaking connection failed. Check your internet and try again.'));
    }));
    await tryPair();
    return { cancel: cancelMatchmaking };
  };
  const leaveDuel = async () => {
    if (duelChannel) await supabase.removeChannel(duelChannel);
    duelChannel = null; duelRoomKey = ''; isHost = false; $('friends-duel-room')?.classList.add('hidden'); onDuelLeft?.();
  };

  const refresh = async () => {
    if (refreshInProgress) return;
    refreshInProgress = true;
    try {
      const [friendRows, requests, sentRequests, invites] = await Promise.all([
        call('glow_list_friends'), call('glow_list_pending_friend_requests'),
        call('glow_list_sent_friend_requests'), call('glow_list_pending_lobby_invites')
      ]);
      friends = friendRows || [];
      const incomingRequestIds = new Set((requests || []).map(request => request.request_id));
      const hasNewFriendRequest = (requests || []).some(request => !knownFriendRequestIds.has(request.request_id));
      knownFriendRequestIds = incomingRequestIds;
      if (hasNewFriendRequest) {
        $('friends-modal')?.classList.remove('hidden');
        status('You have a new friend request. Open Friend Requests to accept or decline.');
      }
      const friendRoot = $('friends-list');
      if ($('lobby-friends-count')) $('lobby-friends-count').textContent = String(friends.length);
      friendRoot.replaceChildren();
      if (!friends.length) friendRoot.innerHTML = '<p class="friends-empty">No friends yet. Use ADD / MANAGE FRIENDS to find players by UID.</p>';
      for (const f of friends) {
        const row = document.createElement('div'); row.className = 'friends-row';
        const info = document.createElement('div'); info.className = 'friends-person';
        info.innerHTML = '<b>' + safe(f.player_name) + '</b><small>UID ' + safe(f.player_uid) + '</small>';
        const actions = document.createElement('div'); actions.className = 'friends-actions friend-quick-action';
        const invite = document.createElement('button'); invite.className = 'secondary friend-plus-button'; invite.textContent = '+';
        invite.setAttribute('aria-label', 'Invite ' + f.player_name + ' to a 1v1'); invite.title = 'Invite to 1v1';
        friendActionButtons.set(String(f.player_uid), invite);
        if (acceptedDuelUids.has(String(f.player_uid)) && duelChannel && isHost && acceptedFriend?.player_uid === f.player_uid) {
          invite.classList.add('friend-start-ready'); invite.textContent = '▶'; invite.title = 'Start 1v1 match'; invite.setAttribute('aria-label', 'Start 1v1 with ' + f.player_name); invite.onclick = () => startDuelMatch(invite);
        } else {
          invite.onclick = async () => { invite.disabled = true; invite.textContent = '…'; try {
            const roomKey = crypto.randomUUID(); await setDuel(roomKey, true, f, 'choice');
            await call('glow_send_lobby_invite', { p_receiver_user_id: f.friend_user_id, p_room_key: roomKey });
            try { await broadcastUser(f.friend_user_id, 'lobby_invite', { roomKey, playerName, playerUid }); } catch (notifyError) { console.warn('Invite saved; live alert unavailable:', notifyError); }
            invite.textContent = '…'; invite.title = 'Waiting for acceptance'; status('1v1 invitation sent to ' + f.player_name + '. Waiting for acceptance…');
          } catch (error) { status(error.message || 'Could not send invite.'); invite.disabled = false; invite.textContent = '+'; } };
        }
        actions.append(invite); row.append(info, actions); friendRoot.append(row);
      }

      const requestRoot = $('friends-requests'); requestRoot.replaceChildren();
      if (!requests?.length) requestRoot.innerHTML = '<p class="friends-empty">No incoming friend requests.</p>';
      for (const request of requests || []) {
        const row = document.createElement('div'); row.className = 'friends-row';
        const info = document.createElement('div'); info.className = 'friends-person';
        info.innerHTML = '<b>' + safe(request.player_name) + '</b><small>UID ' + safe(request.player_uid) + '</small>';
        const actions = document.createElement('div'); actions.className = 'friends-actions';
        for (const [label, accept] of [['ACCEPT', true], ['DECLINE', false]]) {
          const button = document.createElement('button'); button.className = accept ? 'primary' : 'secondary'; button.textContent = label;
          button.onclick = async () => { button.disabled = true; try { await call('glow_respond_friend_request', { p_request_id: request.request_id, p_accept: accept }); await broadcastUser(request.sender_user_id, 'friend_request_update', { accepted: accept, playerUid }); await refresh(); status(accept ? 'Friend added.' : 'Request declined.'); } catch (error) { status(error.message); button.disabled = false; } };
          actions.append(button);
        }
        row.append(info, actions); requestRoot.append(row);
      }

      const sentRoot = $('friends-sent-requests');
      if (sentRoot) {
        sentRoot.replaceChildren();
        if (!sentRequests?.length) sentRoot.innerHTML = '<p class="friends-empty">No pending sent requests.</p>';
        for (const request of sentRequests || []) {
          const row = document.createElement('div'); row.className = 'friends-row';
          const info = document.createElement('div'); info.className = 'friends-person';
          info.innerHTML = '<b>' + safe(request.player_name) + '</b><small>UID ' + safe(request.player_uid) + ' · REQUEST SENT</small>';
          row.append(info); sentRoot.append(row);
        }
      }

      const pendingInvites = invites || [];
      const incomingIds = new Set(pendingInvites.map(invite => invite.invite_id));
      const hasNewInvite = pendingInvites.some(invite => !knownInviteIds.has(invite.invite_id));
      knownInviteIds = incomingIds;
      const inviteRoot = $('friends-invites'); inviteRoot.replaceChildren();
      if (hasNewInvite) { status('You have a new 1v1 invitation.'); }
      if (isInMatch?.()) {
        const nextInvite = pendingInvites.find(invite => !dismissedInviteIds.has(invite.invite_id));
        if (nextInvite) showInvitePrompt(nextInvite);
      } else if (hasNewInvite) { $('friends-modal')?.classList.remove('hidden'); }
      if (!pendingInvites.length) inviteRoot.innerHTML = '<p class="friends-empty">No lobby invitations.</p>';
      for (const invite of pendingInvites) {
        const row = document.createElement('div'); row.className = 'friends-row';
        const info = document.createElement('div'); info.className = 'friends-person';
        info.innerHTML = '<b>' + safe(invite.player_name) + ' invited you to 1v1</b><small>UID ' + safe(invite.player_uid) + '</small>';
        const actions = document.createElement('div'); actions.className = 'friends-actions';
        const accept = document.createElement('button'); accept.className = 'primary'; accept.textContent = 'JOIN';
        accept.onclick = async () => { accept.disabled = true; try { const result = await call('glow_respond_lobby_invite', { p_invite_id: invite.invite_id, p_accept: true }); if (isInMatch?.()) await onLeaveMatch?.(); await setDuel(result[0].room_key, false, { player_name: invite.player_name, player_uid: invite.player_uid, friend_user_id: invite.sender_user_id }); await duelChannel.send({ type: 'broadcast', event: 'accepted', payload: { friend: { player_name: playerName, player_uid: playerUid } } }); status('Joined ' + invite.player_name + '’s duel lobby.'); await refresh(); } catch (error) { status(error.message || 'Could not join lobby.'); accept.disabled = false; } };
        const decline = document.createElement('button'); decline.className = 'secondary'; decline.textContent = 'DECLINE';
        decline.onclick = async () => { try { await call('glow_respond_lobby_invite', { p_invite_id: invite.invite_id, p_accept: false }); await refresh(); } catch (error) { status(error.message); } };
        actions.append(accept, decline); row.append(info, actions); inviteRoot.append(row);
      }
    } catch (error) { status(error.message || 'Could not load friends.'); }
    finally { refreshInProgress = false; }
  };

  userChannel = supabase.channel('glow-user:' + userId, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'friend_request' }, async () => { status('New friend request received.'); await refresh(); })
    .on('broadcast', { event: 'friend_request_update' }, async ({ payload }) => { status(payload?.accepted ? 'Your friend request was accepted.' : 'Your friend request was declined.'); await refresh(); })
    .on('broadcast', { event: 'lobby_invite' }, async ({ payload }) => { status((payload?.playerName || 'A friend') + ' invited you to a 1v1 lobby.'); await refresh(); if (!isInMatch?.()) $('friends-modal')?.classList.remove('hidden'); })
    .on('broadcast', { event: 'party_invite' }, ({ payload }) => { showPartyInvitePrompt(payload); })
    .subscribe(state => {
      if (state === 'SUBSCRIBED') refresh();
      else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') status('Live invite alerts reconnecting. Pending invitations will still be checked automatically.');
    });

  // Realtime broadcasts are only a fast alert, not the source of truth. Poll the
  // authenticated player's pending-invite RPC so invites arrive even if a
  // broadcast is missed, the app reconnects, or the recipient opens later.
  refreshTimer = setInterval(() => {
    if (!document.hidden) refresh();
  }, 5000);

  $('friends-search-form').addEventListener('submit', async event => {
    event.preventDefault();
    const uid = $('friends-search-uid').value.trim();
    const result = $('friends-search-result'); result.textContent = 'Searching…';
    try {
      const rows = await call('glow_find_player_by_uid', { p_uid: uid });
      if (!rows?.length) { result.textContent = 'No player found with that UID.'; return; }
      const player = rows[0]; result.replaceChildren();
      const label = document.createElement('span'); label.textContent = player.player_name + ' · UID ' + player.player_uid;
      const add = document.createElement('button'); add.className = 'primary'; add.textContent = 'SEND FRIEND REQUEST';
      add.onclick = async () => {
        add.disabled = true;
        try {
          await call('glow_send_friend_request', { p_receiver_uid: player.player_uid });
          // The request is persisted in Supabase. A Realtime alert is only a
          // convenience; the recipient's periodic refresh will still receive it.
          if (player.friend_user_id) {
            try { await broadcastUser(player.friend_user_id, 'friend_request', { playerUid }); }
            catch (notifyError) { console.warn('Friend request saved; live alert unavailable:', notifyError); }
          }
          result.textContent = 'Friend request sent to ' + player.player_name + '. They will see it in Friend Requests.';
          await refresh();
        } catch (error) { result.textContent = error.message || 'Could not send request.'; add.disabled = false; }
      };
      result.append(label, add);
    } catch (error) { result.textContent = error.message || 'Search failed.'; }
  });

  $('friends-refresh').onclick = refresh;
  $('lobby-friends-refresh')?.addEventListener('click', refresh);
  const chooseFriendMode = async mode => {
    if (!duelChannel || !isHost || !['duel','party'].includes(mode)) return;
    lobbyKind = mode; partyModeSelectionOpen = false;
    $('friends-play-choice')?.classList.add('hidden');
    $('friends-party-controls')?.classList.toggle('hidden', mode !== 'party');
    const heading = $('friends-duel-room')?.querySelector('.friends-section-head b');
    if (heading) heading.textContent = mode === 'party' ? 'TEAM PARTY LOBBY · UP TO 4 PLAYERS' : 'PRIVATE 1V1 LOBBY';
    await duelChannel.send({ type: 'broadcast', event: 'lobby_mode', payload: { mode } });
    if (mode === 'duel') startDuelMatch($('friends-duel-start'));
    else { revealStartButton(); status('Choose a team mode, then tap START.'); }
  };
  $('friends-choice-duel')?.addEventListener('click', () => chooseFriendMode('duel').catch(error => status(error.message || 'Could not select 1v1.')));
  $('friends-choice-team')?.addEventListener('click', () => chooseFriendMode('party').catch(error => status(error.message || 'Could not select team mode.')));
  $('friends-duel-start').onclick = async () => {
    if (lobbyKind === 'duel') return startDuelMatch($('friends-duel-start'));
    if (!duelChannel || !isHost) return;
    const startButton = $('friends-duel-start');
    if (!partyModeSelectionOpen) {
      partyModeSelectionOpen = true;
      $('friends-party-controls')?.classList.remove('hidden');
      if (startButton) startButton.textContent = 'START MATCH';
      status('Choose one of the three modes, then tap START MATCH.');
      return;
    }
    const count = Object.keys(duelChannel.presenceState()).length;
    if (count < 2) { status('At least one invited player must join before you can start.'); return; }
    if (count > 4) { status('Team size is limited to 4 players.'); return; }
    const payload = { roomKey: duelRoomKey, mode: $('friends-party-mode')?.value || 'royale', ranked: !!$('friends-party-ranked')?.checked, party: true };
    const button = $('friends-duel-start'); button.disabled = true; button.textContent = 'STARTING…';
    try { await duelChannel.send({ type: 'broadcast', event: 'start', payload }); onStartMatch?.({ roomKey: duelRoomKey, friend: acceptedFriend, payload, host: true }); }
    catch (error) { button.disabled = false; revealStartButton(); status(error.message || 'Could not start the match.'); }
  };
  $('friends-duel-leave').onclick = async () => {
    if (duelChannel) await supabase.removeChannel(duelChannel);
    duelChannel = null; duelRoomKey = ''; $('friends-duel-room').classList.add('hidden');
  };
  $('friends-open').onclick = () => { $('friends-modal').classList.remove('hidden'); refresh(); };
  $('friends-close').onclick = () => $('friends-modal').classList.add('hidden');
  $('friends-modal-back').onclick = () => $('friends-modal').classList.add('hidden');
  $('friends-open').disabled = false;
  refresh();

  return {
    refresh,
    findMatch,
    cancelMatchmaking,
    getDuelChannel: () => duelChannel,
    leaveDuel,
    sendGame: payload => duelChannel?.send({ type: 'broadcast', event: 'game', payload: { ...payload, id: userId, name: playerName } }),
    setGameHandler: handler => { onGameMessage = handler; },
    close: async () => { removeInvitePrompt(); removePartyPrompt(); if (refreshTimer) clearInterval(refreshTimer); if (matchStartRetryTimer) clearInterval(matchStartRetryTimer); refreshTimer = null; matchStartRetryTimer = null; if (queueChannel) await supabase.removeChannel(queueChannel); if (userChannel) await supabase.removeChannel(userChannel); if (duelChannel) await supabase.removeChannel(duelChannel); }
  };
}
