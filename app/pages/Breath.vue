<script setup lang="ts">
// A set of flowing silk contours. Only the groups move, so idle rendering stays inexpensive.
const waves = Array.from({ length: 46 }, (_, i) => {
  const u = i / 45
  return (
    'M -8 ' +
    (91 + u * 82) +
    ' C 56 ' +
    (169 - u * 115) +
    ' 117 ' +
    (16 + u * 191) +
    ' 215 ' +
    (93 - u * 73)
  )
})
const folds = Array.from({ length: 28 }, (_, i) => {
  const u = i / 27
  return (
    'M 0 ' +
    (50 + 70 * u) +
    ' Q 36 ' +
    (201 - 30 * u) +
    ' 114 ' +
    (124 - 58 * u) +
    ' T 217 ' +
    (148 - 55 * u)
  )
})
</script>
<template>
  <div class="breath" aria-hidden="true">
    <svg viewBox="0 0 200 200" fill="none">
      <defs>
        <clipPath id="tideDisc"><circle cx="100" cy="100" r="86" /></clipPath>
        <linearGradient id="tideLight" x1=".14" y1="0" x2=".87" y2="1">
          <stop stop-color="#f4ffff" />
          <stop offset=".25" stop-color="#b3f1eb" />
          <stop offset=".55" stop-color="#78bdbc" />
          <stop offset=".82" stop-color="#518e9e" />
          <stop offset="1" stop-color="#ccdee4" />
        </linearGradient>
        <radialGradient id="tideEdge" cx=".52" cy=".47" r=".53">
          <stop offset=".66" stop-color="white" stop-opacity="0" />
          <stop offset=".94" stop-color="#e6fff9" stop-opacity=".52" />
          <stop offset="1" stop-color="#fff" stop-opacity=".94" />
        </radialGradient>
        <linearGradient id="tideVeil" x1="0" y1=".6" x2="1" y2=".22">
          <stop stop-color="#138a88" stop-opacity=".15" />
          <stop offset=".32" stop-color="#fffdeb" stop-opacity=".9" />
          <stop offset=".68" stop-color="#e6ffff" stop-opacity=".08" />
          <stop offset="1" stop-color="#fcfdff" />
        </linearGradient>
        <filter id="tideBlur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <filter id="silkBlur"><feGaussianBlur stdDeviation="3.4" /></filter>
      </defs>
      <g clip-path="url(#tideDisc)">
        <circle cx="100" cy="100" r="86" fill="url(#tideLight)" />
        <g class="tideLift">
          <g filter="url(#tideBlur)">
            <ellipse cx="65" cy="79" rx="46" ry="55" fill="#45c0b8" />
            <ellipse cx="109" cy="163" rx="75" ry="41" fill="#207e8b" />
            <ellipse cx="92" cy="36" rx="43" ry="26" fill="#f5fffa" />
            <ellipse cx="149" cy="63" rx="47" ry="46" fill="#a3dcec" />
            <ellipse cx="34" cy="124" rx="24" ry="31" fill="#2c6f92" />
            <ellipse cx="179" cy="107" rx="43" ry="33" fill="#ffe3b4" />
            <ellipse cx="80" cy="175" rx="44" ry="11" fill="#ffeac7" />
          </g>
          <path
            d="M-18 130C90 33 100 181 213 18C176 134 45 73 10 177Z"
            fill="#eefffe"
            opacity=".88"
            filter="url(#silkBlur)"
          />
          <path
            d="M12 55C61 247 115 -11 209 102Q160 41 100 119T12 55"
            fill="#e4fffa"
            opacity=".82"
            filter="url(#silkBlur)"
          />
          <path v-for="d in waves" :key="d" :d="d" stroke="url(#tideVeil)" stroke-width=".65" />
        </g>
        <g class="tideFlow">
          <path
            v-for="d in folds"
            :key="d"
            :d="d"
            stroke="#f8ffff"
            stroke-opacity=".49"
            stroke-width=".48"
          />
        </g>
        <circle
          cx="100"
          cy="100"
          r="86"
          fill="url(#tideEdge)"
          stroke="#fff"
          stroke-opacity=".76"
          stroke-width="3"
        />
        <path
          d="M24 82C49 -5 142 0 172 60"
          stroke="white"
          stroke-width="1.2"
          stroke-linecap="round"
          opacity=".7"
        />
      </g>
      <ellipse
        cx="100"
        cy="100"
        rx="97"
        ry="88"
        stroke="white"
        stroke-opacity=".65"
        stroke-width=".8"
        transform="rotate(-29 100 100)"
      />
      <ellipse
        cx="100"
        cy="100"
        rx="89"
        ry="96"
        stroke="#68abb0"
        stroke-opacity=".43"
        stroke-width=".65"
        transform="rotate(-33 100 100)"
      />
    </svg>
  </div>
</template>
<style scoped>
.breath {
  width: clamp(106px, 16svh, 164px);
  margin: 0 auto;
  position: relative;
  filter: drop-shadow(0 10px 16px #2c8b9223);
}
.breath:before {
  content: '';
  position: absolute;
  inset: 15%;
  border-radius: 100%;
  background: #7ae8e080;
  box-shadow: 0 0 46px 14px #8cdbdb60;
  z-index: -1;
}
svg {
  width: 100%;
  display: block;
}
@media (prefers-reduced-motion: no-preference) {
  .breath {
    animation: inhale 8s ease-in-out infinite alternate;
  }
  .tideLift,
  .tideFlow {
    transform-origin: center;
    animation: drift 10s ease-in-out infinite alternate;
  }
  .tideFlow {
    animation-duration: 7s;
    animation-direction: alternate-reverse;
  }
  @keyframes inhale {
    to {
      transform: translateY(-5px) scale(1.038);
    }
  }
  @keyframes drift {
    from {
      transform: rotate(-11deg) scale(1.02);
    }
    to {
      transform: rotate(18deg) scale(1.12);
    }
  }
}
</style>
