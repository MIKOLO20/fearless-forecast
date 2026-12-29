"use client";

import { useEffect, useState } from "react";
import { CHAMPIONS, STEPS, Team } from "@/lib/draft";

type Id = "A" | "B";
const SIDES: Team[] = ["Blue", "Red"];
const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"];
const KEY = "fearless-forecast-v2";

type Game = { picks: Record<Id, string[]>; winner: Id | "" };

const toPools = (id: Id, rows: string[]) =>
  Object.fromEntries(ROLES.map((role, i) => [`${id}-${role}`, rows[i].split(",")]));

const DEMO_POOLS = {
  ...toPools("A", [
    "Aatrox,Gnar,Jax,Ornn,Renekton,Rumble",
    "Lee Sin,Vi,Viego,Sejuani,Wukong,Xin Zhao",
    "Ahri,Azir,Orianna,Syndra,Taliyah",
    "Ashe,Jhin,Jinx,Kai'Sa,Xayah,Zeri",
    "Alistar,Braum,Leona,Nautilus,Rakan,Thresh",
  ]),
  ...toPools("B", [
    "Camille,Darius,Jayce,Ornn,Gragas,Yone",
    "Vi,Maokai,Xin Zhao,Viego,Wukong,Sejuani",
    "Akali,Leblanc,Sylas,Viktor,Yone,Corki",
    "Caitlyn,Ezreal,Kalista,Lucian,Varus",
    "Karma,Lulu,Rell,Nautilus,Rakan,Leona",
  ]),
};

export default function Home() {
  const [choices, setChoices] = useState<string[]>([]);
  const [locked, setLocked] = useState<string[]>([]);
  const [game, setGame] = useState(1);
  const [pools, setPools] = useState<Record<string, string[]>>({});
  const [names, setNames] = useState({ A: "Team A", B: "Team B" });
  const [swapped, setSwapped] = useState(false);
  const [history, setHistory] = useState<Game[]>([]);
  const [winner, setWinner] = useState<Id | "">("");
  const [editing, setEditing] = useState("");
  const [hovered, setHovered] = useState("");
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved) {
        setChoices(saved.choices);
        setLocked(saved.locked);
        setGame(saved.game);
        setPools(saved.pools);
        setNames(saved.names);
        setSwapped(saved.swapped);
        setHistory(saved.history || []);
        setWinner(saved.winner || "");
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ choices, locked, game, pools, names, swapped, history, winner }));
    } catch {}
  }, [loaded, choices, locked, game, pools, names, swapped, history, winner]);

  const step = STEPS[choices.length];
  const gone = [...locked, ...choices.filter((_, i) => STEPS[i].type === "pick")];
  const teamOn = (side: Team): Id => ((side === "Blue") !== swapped ? "A" : "B");
  const sideOf = (id: Id): Team => (teamOn("Blue") === id ? "Blue" : "Red");

  const list = (side: Team, type: "ban" | "pick") =>
    choices.filter((_, i) => STEPS[i].team === side && STEPS[i].type === type);

  const left = (key: string) => (pools[key] || []).filter((c) => !gone.includes(c));

  const label = (key: string) => {
    const [id, role] = key.split("-");
    return `${names[id as Id]} ${role}`;
  };

  const hasPicked = (side: Team, key: string) =>
    list(side, "pick").some((c) => pools[key]?.includes(c));

  const spare = (side: Team, key: string) =>
    left(key).length - ((hasPicked(side, key) ? 5 : 6) - game);

  function color(side: Team, key: string) {
    const extra = spare(side, key);
    if (extra < 0) return "#ff3b4e";
    if (extra === 0) return "#ffc233";
    return "#35d07f";
  }

  function suggestions() {
    if (!step) return [];
    const mySide = step.team;
    const foeSide: Team = mySide === "Blue" ? "Red" : "Blue";
    const keys = (side: Team) => ROLES.map((r) => `${teamOn(side)}-${r}`);
    const picking = step.type === "pick";

    return CHAMPIONS.filter((c) => !gone.includes(c) && !choices.includes(c))
      .map((name) => {
        const mine = keys(mySide).filter(
          (k) => !hasPicked(mySide, k) && pools[k]?.includes(name)
        );
        const foes = keys(foeSide).filter(
          (k) => pools[k]?.includes(name) && (picking || !hasPicked(foeSide, k))
        );
        const useful = picking
          ? game < 5 && mine.length > 0 && foes.length > 0
          : mine.length === 0 && foes.length > 0;
        if (!useful) return null;

        const weight = (side: Team, k: string) => 1 / (Math.max(spare(side, k), 0) + 1);
        const hurt = foes.reduce((sum, k) => sum + weight(foeSide, k), 0);
        const cost = mine.reduce((sum, k) => sum + weight(mySide, k), 0);
        const target = foes[0];
        const reason = picking
          ? `Takes it from ${label(target)} for the series (${left(target).length} → ${left(target).length - 1})`
          : `Denies ${label(target)} in this game only`;
        return { name, reason, score: picking ? hurt - cost / 2 : hurt };
      })
      .flatMap((tip) => (tip ? [tip] : []))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }

  const current = (): Game => ({
    picks: { A: list(sideOf("A"), "pick"), B: list(sideOf("B"), "pick") },
    winner,
  });
  const played = step ? history : [...history, current()];
  const wins = (id: Id) => played.filter((g) => g.winner === id).length;
  const seriesOver = wins("A") >= 3 || wins("B") >= 3;
  const usedIn = (name: string) =>
    history.findIndex((g) => [...g.picks.A, ...g.picks.B].includes(name)) + 1;

  function clickChampion(name: string) {
    if (!editing) {
      setChoices([...choices, name]);
      setHovered("");
      setSearch("");
      return;
    }
    const pool = pools[editing] || [];
    const updated = pool.includes(name) ? pool.filter((c) => c !== name) : [...pool, name];
    setPools({ ...pools, [editing]: updated });
  }

  function nextGame() {
    setHistory([...history, current()]);
    setWinner("");
    setLocked(gone);
    setChoices([]);
    setGame(game + 1);
  }

  function reset() {
    setChoices([]);
    setLocked([]);
    setHistory([]);
    setWinner("");
    setGame(1);
    setSwapped(false);
    setEditing("");
  }

  function loadDemo() {
    if (!window.confirm("Replace your teams and series with demo data?")) return;
    reset();
    setNames({ A: "Lagos Lions", B: "Abuja Hawks" });
    setPools(DEMO_POOLS);
  }

  const tips = editing ? [] : suggestions();
  const affected = Object.keys(pools).filter((k) => left(k).includes(hovered));

  let hint = step
    ? `${STEPS.length - choices.length} draft clicks until you can start the next game.`
    : game < 5 ? "Draft complete. Click Next game." : "Series complete.";
  if (affected.length) {
    hint = affected.map((k) => `${label(k)} would have ${left(k).length - 1} left.`).join(" ");
  }
  if (editing) {
    hint = `Choosing comfort champions for ${label(editing)}. Click Done when finished.`;
  }

  return (
    <main>
      <header>
        <h1>Fearless Forecast</h1>
        <p>See what today&apos;s pick costs you in Game 5</p>
        <div className={`banner ${step ? step.team.toLowerCase() : ""}`}>
          Game {game} of 5 ·{" "}
          {step ? `${names[teamOn(step.team)]} to ${step.type}` : "Draft complete"}
        </div>
      </header>

      <div className="controls">
        <button onClick={loadDemo}>⚡ Load demo</button>
        <button onClick={() => setSwapped(!swapped)} disabled={choices.length > 0}>
          ⇄ Swap sides
        </button>
      </div>

      <h2 style={{ textAlign: "center", marginBottom: 12 }}>
        {names.A} {wins("A")} : {wins("B")} {names.B}
      </h2>

      {!step && (
        <div className="controls" style={{ justifyContent: "center" }}>
          <span>Who won Game {game}?</span>
          {(["A", "B"] as Id[]).map((id) => (
            <button key={id} onClick={() => setWinner(id)}>
              {winner === id ? "🏆 " : ""}{names[id]}
            </button>
          ))}
        </div>
      )}

      <div className="teams">
        {SIDES.map((side) => {
          const id = teamOn(side);
          return (
            <section key={id} className={`team ${side.toLowerCase()}`}>
              <h3>{sideOf(id)} side (click the name to edit)</h3>
              <input
                value={names[id]}
                onChange={(e) => setNames({ ...names, [id]: e.target.value })}
                aria-label={`${side} team name`}
                style={{ width: "100%", background: "transparent", border: "none", fontSize: 22, fontWeight: 700 }}
              />

              {(["pick", "ban"] as const).map((type) => (
                <div key={type}>
                  <h3>{type}s</h3>
                  <div className="slots">
                    {[0, 1, 2, 3, 4].map((i) => {
                      const name = list(side, type)[i];
                      return (
                        <div key={i} className={`slot ${type} ${name ? "filled" : ""}`}>
                          {name || i + 1}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <h3>Danger map (click a player)</h3>
              {ROLES.map((role) => {
                const key = `${id}-${role}`;
                const total = pools[key]?.length || 0;
                const count = left(key).length;
                return (
                  <button
                    key={key}
                    className={`player ${editing === key ? "active" : ""}`}
                    onClick={() => setEditing(editing === key ? "" : key)}
                  >
                    <span>
                      <b>{role}</b>
                      {total ? `${count} of ${total} left` : "not set"}
                    </span>
                    <div className="track">
                      <div
                        className="fill"
                        style={{
                          width: total ? `${(count / total) * 100}%` : 0,
                          background: color(side, key),
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </section>
          );
        })}
      </div>

      {tips.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h3>🎯 Starve the enemy</h3>
          <div className="controls">
            {tips.map((tip) => (
              <button key={tip.name} onClick={() => clickChampion(tip.name)}>
                <b>{tip.name}</b>
                <br />
                <small>{tip.reason}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="controls">
        <input
          placeholder="Search champion..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {editing && <button onClick={() => setEditing("")}>✓ Done</button>}
        <button onClick={() => { setChoices(choices.slice(0, -1)); setWinner(""); }} disabled={!choices.length}>
          Undo
        </button>
        <button onClick={nextGame} disabled={!!step || game === 5 || seriesOver}>
          Next game →
        </button>
        <button onClick={reset}>Reset series</button>
      </div>
      <p className="hint">{hint}</p>

      {locked.length > 0 && (
        <section style={{ marginBottom: 16 }}>
          <h3>🔒 Locked for this series ({locked.length})</h3>
          <div className="controls">
            {locked.map((name) => (
              <span key={name} className="slot filled" style={{ padding: "4px 10px" }}>
                {name}{usedIn(name) ? ` · G${usedIn(name)}` : ""}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="grid">
        {CHAMPIONS.filter((c) => c.toLowerCase().includes(search.toLowerCase())).map((name) => {
          const used = locked.includes(name);
          const taken = choices.includes(name);
          return (
            <button
              key={name}
              className={`champ ${pools[editing]?.includes(name) ? "pool" : ""}`}
              disabled={!editing && (used || taken || !step)}
              onClick={() => clickChampion(name)}
              onMouseEnter={() => setHovered(name)}
              onMouseLeave={() => setHovered("")}
            >
              {name}
              {used ? " 🔒" : ""}
            </button>
          );
        })}
      </div>
      {played.length > 0 && (
        <section style={{ marginTop: 24 }}>
          <h2>Match history</h2>
          {played.map((g, i) => (
            <div key={i} className="team" style={{ marginTop: 8 }}>
              <b>Game {i + 1}{g.winner ? ` · ${names[g.winner]} won` : ""}</b>
              <p>{names.A}: {g.picks.A.join(", ")}</p>
              <p>{names.B}: {g.picks.B.join(", ")}</p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}