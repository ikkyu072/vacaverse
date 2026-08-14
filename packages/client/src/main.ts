import './style.css';
import {
  GameEngine,
  ActionType,
  buildDeckFromDefinitions,
  registerSkill,
  CardType,
  SkillTiming,
  EffectType,
  EffectDuration,
  TargetType,
  SlotId,
  Phase
} from '@vacaverse/engine';

// Import JSON card definitions directly using Vite's JSON loader
import grade0Raw from '../../../data/cards/grade0.json';
import grade1Raw from '../../../data/cards/grade1.json';
import grade2Raw from '../../../data/cards/grade2.json';
import grade3Raw from '../../../data/cards/grade3.json';
import eventsRaw from '../../../data/cards/events.json';

const allCardDefinitions = [
  ...grade0Raw,
  ...grade1Raw,
  ...grade2Raw,
  ...grade3Raw,
  ...eventsRaw
] as any[];

// --- Register Skills in the Engine ---
registerSkill({
  id: 'skill_emperor_draw',
  name: 'Emperor Decree',
  description: 'Draw 1 card once per turn during Main Phase',
  timing: SkillTiming.MAIN_PHASE,
  condition: null,
  cost: {},
  effects: [
    {
      type: EffectType.DRAW,
      target: { type: TargetType.PLAYER },
      amount: 1,
      duration: EffectDuration.INSTANT
    }
  ],
  usesPerTurn: 1
});

registerSkill({
  id: 'skill_soul_charge_1',
  name: 'Soul Charge',
  description: 'ON_CALL: Soul Charge 1',
  timing: SkillTiming.ON_CALL,
  condition: null,
  cost: {},
  effects: [
    {
      type: EffectType.SOUL_CHARGE,
      target: { type: TargetType.PLAYER },
      amount: 1,
      duration: EffectDuration.INSTANT
    }
  ],
  usesPerTurn: null
});

registerSkill({
  id: 'skill_power_up_5k',
  name: 'Focus energy',
  description: 'Gain +5000 power until end of turn',
  timing: SkillTiming.MAIN_PHASE,
  condition: null,
  cost: {},
  effects: [
    {
      type: EffectType.POWER_UP,
      target: { type: TargetType.SELF },
      amount: 5000,
      duration: EffectDuration.UNTIL_END_OF_TURN
    }
  ],
  usesPerTurn: 1
});

registerSkill({
  id: 'skill_draw_1_on_ride',
  name: 'Divine Ride',
  description: 'ON_RIDE: Draw 1 card',
  timing: SkillTiming.ON_RIDE,
  condition: null,
  cost: {},
  effects: [
    {
      type: EffectType.DRAW,
      target: { type: TargetType.PLAYER },
      amount: 1,
      duration: EffectDuration.INSTANT
    }
  ],
  usesPerTurn: null
});

// Create 50-card decks for both players
const player1Deck = buildDeckFromDefinitions(allCardDefinitions);
const player2Deck = buildDeckFromDefinitions(allCardDefinitions);

// Initialize Game Engine
const engine = new GameEngine('vacaverse-test-game', 'Player 1', player1Deck, 'Player 2', player2Deck);

// Auto-start the game
engine.dispatch({ type: ActionType.START_GAME, player: 'player1' });

// Global Selected Card Trackers
let selectedCardId: string | null = null;

// Renders the entire game state onto the grid layout
function renderGame(): void {
  const state = engine.state;
  const p1 = state.players.player1;
  const p2 = state.players.player2;

  // Render player stats & labels
  const p1DamageEl = document.getElementById('player-damage')!;
  const p1HandCountEl = document.getElementById('player-hand-count')!;
  const p1NameEl = document.getElementById('player-name')!;
  const p1DeckCountEl = document.getElementById('player-deck-count')!;

  const p2DamageEl = document.getElementById('opponent-damage')!;
  const p2HandCountEl = document.getElementById('opponent-hand-count')!;
  const p2NameEl = document.getElementById('opponent-name')!;
  const p2DeckCountEl = document.getElementById('opponent-deck-count')!;

  p1DamageEl.textContent = String(p1.damage);
  p1HandCountEl.textContent = String(p1.hand.length);
  p1NameEl.textContent = p1.name + (state.currentPlayer === 'player1' ? ' (Active)' : '');
  p1DeckCountEl.textContent = String(p1.deck.length);

  p2DamageEl.textContent = String(p2.damage);
  p2HandCountEl.textContent = String(p2.hand.length);
  p2NameEl.textContent = p2.name + (state.currentPlayer === 'player2' ? ' (Active)' : '');
  p2DeckCountEl.textContent = String(p2.deck.length);

  // Render System display
  const phaseDisplay = document.getElementById('phase-display')!;
  const turnDisplay = document.getElementById('turn-display')!;
  phaseDisplay.textContent = state.phase;
  if (state.battleState) {
    phaseDisplay.textContent = `BATTLE: ${state.battleState.step}`;
  }
  turnDisplay.textContent = `Turn ${state.turnNumber} (${state.currentPlayer === 'player1' ? 'Player 1' : 'Player 2'})`;

  // Render Main / Side units
  const slots = [
    { id: 'player-MAIN_UNIT', player: p1, slot: 'MAIN_UNIT', isMain: true },
    { id: 'player-FRONT_LEFT', player: p1, slot: SlotId.FRONT_LEFT },
    { id: 'player-FRONT_RIGHT', player: p1, slot: SlotId.FRONT_RIGHT },
    { id: 'player-BACK_LEFT', player: p1, slot: SlotId.BACK_LEFT },
    { id: 'player-BACK_MID', player: p1, slot: SlotId.BACK_MID },
    { id: 'player-BACK_RIGHT', player: p1, slot: SlotId.BACK_RIGHT },

    { id: 'opponent-MAIN_UNIT', player: p2, slot: 'MAIN_UNIT', isMain: true },
    { id: 'opponent-FRONT_LEFT', player: p2, slot: SlotId.FRONT_LEFT },
    { id: 'opponent-FRONT_RIGHT', player: p2, slot: SlotId.FRONT_RIGHT },
    { id: 'opponent-BACK_LEFT', player: p2, slot: SlotId.BACK_LEFT },
    { id: 'opponent-BACK_MID', player: p2, slot: SlotId.BACK_MID },
    { id: 'opponent-BACK_RIGHT', player: p2, slot: SlotId.BACK_RIGHT },
  ];

  for (const s of slots) {
    const el = document.getElementById(s.id)!;
    el.innerHTML = '';
    const unit = s.isMain ? s.player.mainUnit : s.player.sideUnits[s.slot as SlotId];

    if (unit) {
      el.className = 'card-slot occupied';

      const cardEl = document.createElement('div');
      cardEl.className = `card-item ${unit.state === 'REST' ? 'rest-state' : ''}`;

      const skillsHTML = unit.cardDefinition.skills.map(sk =>
        `<button class="skill-trigger-btn" data-card-id="${unit.cardInstanceId}" data-skill-id="${sk}">Skill</button>`
      ).join('');

      cardEl.innerHTML = `
        <div class="card-grade">${unit.cardDefinition.grade}</div>
        <div class="card-name">${unit.cardDefinition.name}</div>
        <div class="card-stats">
          <span class="card-power">P:${unit.currentPower}</span>
          <span class="card-guard">G:${unit.currentGuard}</span>
        </div>
        <div class="card-actions-wrapper">
          ${skillsHTML}
        </div>
      `;
      el.appendChild(cardEl);
    } else {
      el.className = 'card-slot empty';
      el.innerHTML = `<span class="slot-label">${s.slot.replace('_', ' ')}</span>`;
    }
  }

  // Render Emperor Zones
  renderEmperor(p1, 'player-emperor');
  renderEmperor(p2, 'opponent-emperor');

  // Render Drop Zones
  renderDropZone(p1, 'player-drop-zone');
  renderDropZone(p2, 'opponent-drop-zone');

  // Render Guardian Zone
  const guardianContainer = document.getElementById('guardian-zone')!;
  guardianContainer.innerHTML = '';
  const activeGuardians = [...p1.guardianZone, ...p2.guardianZone];
  if (activeGuardians.length > 0) {
    for (const g of activeGuardians) {
      const gEl = document.createElement('div');
      gEl.className = 'card-item';
      gEl.innerHTML = `
        <div class="card-grade">${g.definition.grade}</div>
        <div class="card-name">${g.definition.name}</div>
        <div class="card-stats">
          <span class="card-guard">G:${g.definition.guard}</span>
        </div>
      `;
      guardianContainer.appendChild(gEl);
    }
  } else {
    guardianContainer.innerHTML = '<div class="guardian-placeholder">No Guardians Active</div>';
  }

  // Render Player Hand
  const handContainer = document.getElementById('player-hand')!;
  handContainer.innerHTML = '';
  p1.hand.forEach(c => {
    const cardEl = document.createElement('div');
    cardEl.className = `card-item ${selectedCardId === c.instanceId ? 'selected' : ''}`;
    cardEl.innerHTML = `
      <div class="card-grade">${c.definition.grade}</div>
      <div class="card-name">${c.definition.name}</div>
      <div class="card-stats">
        <span class="card-power">P:${c.definition.power}</span>
        <span class="card-guard">G:${c.definition.guard}</span>
      </div>
    `;
    cardEl.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedCardId = selectedCardId === c.instanceId ? null : c.instanceId;
      renderGame();
    });
    handContainer.appendChild(cardEl);
  });

  // Attach event triggers to skill buttons dynamically
  document.querySelectorAll('.skill-trigger-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cid = btn.getAttribute('data-card-id')!;
      const sid = btn.getAttribute('data-skill-id')!;
      const res = engine.dispatch({
        type: ActionType.ACTIVATE_SKILL,
        player: 'player1',
        cardInstanceId: cid,
        skillId: sid
      });
      if (res.success) {
        alert(`Activated skill: ${sid}!`);
      } else {
        alert(`Failed to activate skill: ${res.error}`);
      }
      renderGame();
    });
  });
}

function renderEmperor(player: any, elementId: string): void {
  const el = document.getElementById(elementId)!;
  el.innerHTML = '';
  // Load Emperor from deck list or find it in emperorZone
  // For UI foundation, let's show Ashoka in the emperor zone directly
  const empCard = player.emperorZone || player.deck.find((c: any) => c.definition.type === CardType.EMPEROR);

  if (empCard) {
    el.className = 'card-slot occupied';
    const cardEl = document.createElement('div');
    cardEl.className = 'card-item emperor-card';
    cardEl.innerHTML = `
      <div class="card-name" style="color: var(--neon-gold);">${empCard.definition.name}</div>
      <button class="emperor-skill-btn" data-card-id="${empCard.instanceId}">Skill</button>
    `;
    // Add skill trigger
    cardEl.querySelector('.emperor-skill-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = engine.dispatch({
        type: ActionType.ACTIVATE_SKILL,
        player: player.id,
        cardInstanceId: empCard.instanceId,
        skillId: 'skill_emperor_draw'
      });
      if (res.success) {
        alert('Emperor skill activated! Drew 1 card.');
      } else {
        alert(`Skill validation failed: ${res.error}`);
      }
      renderGame();
    });
    el.appendChild(cardEl);
  } else {
    el.className = 'card-slot empty';
    el.innerHTML = '<span class="slot-label">Emperor</span>';
  }
}

function renderDropZone(player: any, elementId: string): void {
  const el = document.getElementById(elementId)!;
  el.innerHTML = '';
  if (player.dropZone.length > 0) {
    el.className = 'card-slot occupied drop';
    el.innerHTML = `<span class="slot-label">Drop (${player.dropZone.length})</span>`;
  } else {
    el.className = 'card-slot empty drop';
    el.innerHTML = '<span class="slot-label">Drop</span>';
  }
}

// --- Wire UI Interaction Nodes ---

// Next Phase Buttons
const nextPhaseBtn = document.getElementById('btn-next-phase')!;
nextPhaseBtn.addEventListener('click', () => {
  const activePlayer = engine.state.currentPlayer;
  const res = engine.dispatch({
    type: ActionType.ADVANCE_PHASE,
    player: activePlayer
  });
  if (!res.success) {
    alert(`Cannot advance phase: ${res.error}`);
  }
  renderGame();
});

// Board Slots Click Listeners (Ride, Call, Attack, Boost, Guard)
document.querySelectorAll('.card-slot').forEach(slot => {
  slot.addEventListener('click', () => {
    const zone = slot.getAttribute('data-zone');
    const slotId = slot.getAttribute('data-slot');
    const playerVal = slot.getAttribute('data-player') as 'player1' | 'player2';

    if (zone === 'FIELD' && playerVal === 'player1') {
      // 1. RIDE Action (RIDE Phase + MAIN_UNIT)
      if (selectedCardId && slotId === 'MAIN_UNIT' && engine.state.phase === Phase.RIDE) {
        const res = engine.dispatch({
          type: ActionType.RIDE,
          player: 'player1',
          cardInstanceId: selectedCardId
        });
        if (res.success) {
          selectedCardId = null;
        } else {
          alert(`Ride failed: ${res.error}`);
        }
        renderGame();
        return;
      }

      // 2. CALL Action (MAIN Phase)
      if (selectedCardId && slotId !== 'MAIN_UNIT' && engine.state.phase === Phase.MAIN) {
        const res = engine.dispatch({
          type: ActionType.CALL,
          player: 'player1',
          cardInstanceId: selectedCardId,
          targetSlot: slotId as SlotId
        });
        if (res.success) {
          selectedCardId = null;
        } else {
          alert(`Call failed: ${res.error}`);
        }
        renderGame();
        return;
      }
    }
  });
});

// Initial Render
renderGame();
