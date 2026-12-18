<template>
    <div class="new-home">
        <section class="hero">
            <div class="hero-copy">
                <span class="eyebrow">The next generation of play</span>
                <h1>Play bold.<br /><em>Win big.</em></h1>
                <p>Provably fair games, instant rewards, and a community built around the thrill.</p>
                <div class="hero-actions">
                    <router-link to="/crash" class="primary-action">Explore games</router-link>
                    <router-link to="/leaderboard" class="secondary-action">View leaderboard</router-link>
                </div>
            </div>
            <div class="hero-orbit" aria-hidden="true">
                <div class="orbit-ring ring-one"></div>
                <div class="orbit-ring ring-two"></div>
                <div class="hero-chip">
                    <span>Daily jackpot</span>
                    <strong>LIVE</strong>
                </div>
            </div>
        </section>

        <section class="games-section">
            <div class="section-heading">
                <div>
                    <span>Choose your arena</span>
                    <h2>Popular games</h2>
                </div>
                <router-link to="/crash">Browse all</router-link>
            </div>
            <div class="game-grid">
                <router-link v-for="game in games" v-bind:key="game.name" v-bind:to="game.path" class="game-card" v-bind:class="game.accent">
                    <span class="game-index">{{ game.index }}</span>
                    <span class="game-icon">{{ game.icon }}</span>
                    <div>
                        <h3>{{ game.name }}</h3>
                        <p>{{ game.description }}</p>
                    </div>
                    <span class="play-arrow">→</span>
                </router-link>
            </div>
        </section>

        <section class="activity-strip">
            <div>
                <span class="activity-dot"></span>
                <strong>Live activity</strong>
            </div>
            <p>Provably fair results and instant payouts across every game.</p>
        </section>

        <Bets />
    </div>
</template>

<script>
    import Bets from '@/components/bets/Bets';

    export default {
        name: 'NewUiHome',
        components: { Bets },
        data() {
            return {
                games: [
                    { name: 'Crash', description: 'Cash out before the climb', path: '/crash', icon: '↗', accent: 'violet', index: '01' },
                    { name: 'Battles', description: 'Open cases head-to-head', path: '/battles', icon: '⚔', accent: 'orange', index: '02' },
                    { name: 'Blackjack', description: 'Classic cards, modern pace', path: '/blackjack', icon: '♠', accent: 'blue', index: '03' },
                    { name: 'Dice', description: 'Choose your odds', path: '/dice', icon: '◆', accent: 'green', index: '04' },
                    { name: 'Mines', description: 'Find the safe tiles', path: '/mines', icon: '✦', accent: 'pink', index: '05' },
                    { name: 'Unbox', description: 'Reveal rare rewards', path: '/unbox', icon: '□', accent: 'cyan', index: '06' }
                ]
            }
        }
    }
</script>

<style scoped>
    .new-home {
        max-width: 1240px;
        margin: 0 auto;
        padding: 34px 28px 70px;
    }

    .hero {
        min-height: 390px;
        position: relative;
        display: grid;
        grid-template-columns: 1.15fr .85fr;
        align-items: center;
        overflow: hidden;
        padding: 54px 64px;
        border: 1px solid rgba(148, 163, 184, 0.14);
        border-radius: 28px;
        background:
            radial-gradient(circle at 82% 20%, rgba(124, 58, 237, 0.38), transparent 33%),
            linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.94));
        box-shadow: 0 35px 100px rgba(0, 0, 0, 0.28);
    }

    .eyebrow {
        display: block;
        margin-bottom: 18px;
        color: #a5b4fc;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: .18em;
        text-transform: uppercase;
    }

    h1 {
        margin: 0;
        color: #ffffff;
        font-size: clamp(56px, 6vw, 88px);
        line-height: .88;
        letter-spacing: -.065em;
    }

    h1 em {
        color: #a78bfa;
        font-style: normal;
    }

    .hero-copy p {
        max-width: 520px;
        margin: 24px 0 0;
        color: #aebbd1;
        font-size: 17px;
        line-height: 1.6;
    }

    .hero-actions {
        display: flex;
        gap: 10px;
        margin-top: 30px;
    }

    .hero-actions a {
        height: 46px;
        display: inline-flex;
        align-items: center;
        padding: 0 18px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 800;
    }

    .primary-action {
        color: white;
        background: #6366f1;
        box-shadow: 0 12px 30px rgba(99, 102, 241, 0.32);
    }

    .secondary-action {
        color: #e2e8f0;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.12);
    }

    .hero-orbit {
        height: 280px;
        position: relative;
        display: grid;
        place-items: center;
    }

    .orbit-ring {
        position: absolute;
        border: 1px solid rgba(167, 139, 250, 0.24);
        border-radius: 50%;
    }

    .ring-one { width: 260px; height: 260px; }
    .ring-two { width: 190px; height: 190px; border-style: dashed; }

    .hero-chip {
        width: 132px;
        height: 132px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 50%;
        background: linear-gradient(145deg, #8b5cf6, #4f46e5);
        box-shadow: 0 28px 70px rgba(79, 70, 229, 0.5);
    }

    .hero-chip span { color: #ddd6fe; font-size: 11px; }
    .hero-chip strong { margin-top: 4px; color: white; font-size: 24px; }

    .games-section { margin-top: 54px; }

    .section-heading {
        display: flex;
        align-items: end;
        justify-content: space-between;
        margin-bottom: 18px;
    }

    .section-heading span { color: #64748b; font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
    .section-heading h2 { margin-top: 4px; color: #f8fafc; font-size: 30px; letter-spacing: -.04em; }
    .section-heading a { color: #a5b4fc; font-size: 13px; font-weight: 800; }

    .game-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
    }

    .game-card {
        min-height: 190px;
        position: relative;
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: end;
        gap: 16px;
        overflow: hidden;
        padding: 22px;
        border: 1px solid rgba(148, 163, 184, 0.13);
        border-radius: 20px;
        background: linear-gradient(145deg, rgba(30, 41, 59, 0.82), rgba(15, 23, 42, 0.92));
        transition: transform .22s ease, border-color .22s ease;
    }

    .game-card:hover {
        transform: translateY(-5px);
        border-color: rgba(165, 180, 252, .48);
    }

    .game-card::before {
        content: '';
        width: 180px;
        height: 180px;
        position: absolute;
        top: -90px;
        right: -70px;
        border-radius: 50%;
        background: var(--game-glow, rgba(99,102,241,.26));
        filter: blur(8px);
    }

    .game-card.violet { --game-glow: rgba(139,92,246,.38); }
    .game-card.orange { --game-glow: rgba(249,115,22,.34); }
    .game-card.blue { --game-glow: rgba(59,130,246,.34); }
    .game-card.green { --game-glow: rgba(16,185,129,.34); }
    .game-card.pink { --game-glow: rgba(236,72,153,.34); }
    .game-card.cyan { --game-glow: rgba(6,182,212,.34); }

    .game-index {
        position: absolute;
        top: 18px;
        right: 18px;
        color: #64748b;
        font-size: 11px;
        font-weight: 800;
    }

    .game-icon {
        width: 58px;
        height: 58px;
        display: grid;
        place-items: center;
        align-self: start;
        border-radius: 16px;
        color: white;
        background: rgba(255, 255, 255, 0.09);
        font-size: 27px;
    }

    .game-card h3 { color: #f8fafc; font-size: 21px; }
    .game-card p { margin-top: 5px; color: #94a3b8; font-size: 12px; }
    .play-arrow { color: #c7d2fe; font-size: 22px; }

    .activity-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 18px;
        padding: 18px 20px;
        border: 1px solid rgba(148, 163, 184, 0.12);
        border-radius: 16px;
        background: rgba(15, 23, 42, 0.65);
    }

    .activity-strip div { display: flex; align-items: center; gap: 9px; color: #e2e8f0; }
    .activity-strip p { color: #64748b; font-size: 13px; }
    .activity-dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; box-shadow: 0 0 16px #34d399; }

    @media only screen and (max-width: 900px) {
        .hero { grid-template-columns: 1fr; padding: 42px 34px; }
        .hero-orbit { display: none; }
        .game-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media only screen and (max-width: 560px) {
        .new-home { padding: 18px 12px 50px; }
        .hero { min-height: 350px; padding: 34px 24px; }
        h1 { font-size: 52px; }
        .hero-actions { flex-direction: column; align-items: stretch; }
        .hero-actions a { justify-content: center; }
        .game-grid { grid-template-columns: 1fr; }
        .activity-strip { align-items: flex-start; flex-direction: column; gap: 8px; }
    }
</style>
