<template>
  <div class="landing-page">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">ImLate Administration</p>
        <h1 class="hero-title">Registration system.</h1>
        <p class="hero-text">
          Welcome back, {{ userName }}. ImLate gives your team one clear place to manage visitors, follow attendance
          activity, and keep access workflows organized.
        </p>
        <div class="hero-actions">
          <a
            href="https://imlate.buzyka.com/getting-started.html"
            target="_blank"
            rel="noopener"
            class="hero-action hero-action--brand"
          >
            Getting Started
          </a>
          <a href="https://imlate.buzyka.com/" target="_blank" rel="noopener" class="hero-action hero-action--alt">
            Documentation
          </a>
        </div>
      </div>

      <div class="hero-visual" aria-hidden="true">
        <img :src="heroLogo" alt="" class="hero-logo" />
      </div>
    </section>

    <section class="feature-grid">
      <a
        v-for="feature in features"
        :key="feature.title"
        :href="feature.href"
        target="_blank"
        rel="noopener"
        class="feature-card"
      >
        <el-icon class="feature-icon" :size="32" aria-hidden="true"><component :is="feature.icon" /></el-icon>
        <h2 class="feature-title">{{ feature.title }}</h2>
        <p class="feature-details">{{ feature.details }}</p>
      </a>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { DataAnalysis, Document, Setting } from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth.js'
import heroLogo from '../assets/big-logo.png'

const auth = useAuthStore()
const userName = computed(() => auth.userName)

const features = [
  {
    title: 'Getting Started',
    href: 'https://imlate.buzyka.com/getting-started.html',
    icon: Document,
    details: 'Open the quickest path to setup, first steps, and the main ImLate workflow.',
  },
  {
    title: 'Admin Panel',
    href: 'https://imlate.buzyka.com/admin/index.html',
    icon: Setting,
    details: 'Manage visitors, admin users, profile details, branding, and system settings.',
  },
  {
    title: 'Tracking point',
    href: 'https://imlate.buzyka.com/public-frontend/index.html',
    icon: DataAnalysis,
    details: 'Read how the public tracking part works, including the RFID reader flow and attendance events.',
  },
]
</script>

<style scoped>
/* The only screen that uses the brand navy and orange (design system rule). */
.landing-page {
  box-sizing: border-box;
  width: 100%;
  max-width: var(--il-content-max);
  padding: var(--il-space-6) var(--il-page-padding-x) var(--il-space-3);
  color: var(--il-text-body);
  animation: il-fade-up var(--il-dur-enter) var(--il-ease);
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 560px) minmax(260px, 1fr);
  gap: var(--il-space-12);
  align-items: center;
  justify-content: space-between;
  padding: var(--il-space-3) 0 var(--il-space-9);
  border-bottom: 2px solid var(--il-orange);
}

.eyebrow {
  margin: 0;
  color: var(--il-navy);
  font-size: var(--il-fs-eyebrow);
  font-weight: var(--il-fw-bold);
  letter-spacing: var(--il-tracking-eyebrow);
  text-transform: uppercase;
}

.hero-title {
  max-width: 10ch;
  margin: 10px 0 0;
  color: var(--il-navy);
  font-size: var(--il-fs-hero);
  font-weight: var(--il-fw-regular);
  line-height: var(--il-lh-hero);
}

.hero-text {
  max-width: 34rem;
  margin: var(--il-space-5) 0 0;
  font-size: 1.04rem; /* no token: the kit uses this literal too */
  line-height: var(--il-lh-relaxed);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px; /* no token: the kit uses this literal too */
  margin-top: var(--il-space-8);
}

.hero-action {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 164px; /* no token: the kit's PillButton width */
  padding: var(--il-space-3) var(--il-space-6);
  border: 1px solid transparent;
  border-radius: var(--il-radius-pill);
  font-size: var(--el-font-size-base);
  font-weight: var(--il-fw-semibold);
  text-decoration: none;
  transition:
    background-color var(--il-dur-fast) var(--il-ease),
    color var(--il-dur-fast) var(--il-ease),
    border-color var(--il-dur-fast) var(--il-ease);
}

.hero-action--brand {
  background: var(--il-orange);
  color: var(--el-color-white);
}

.hero-action--brand:hover {
  background: var(--il-orange-dark);
}

.hero-action--alt {
  border-color: var(--il-navy);
  color: var(--il-navy);
  background: transparent;
}

.hero-action--alt:hover {
  border-color: var(--il-navy-light);
  color: var(--il-navy-light);
  background: var(--il-navy-05);
}

.hero-visual {
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-logo {
  display: block;
  width: min(100%, 260px);
  height: auto;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--il-space-5);
  margin-top: var(--il-space-8);
}

.feature-card {
  display: block;
  padding: var(--il-space-7);
  background: var(--el-bg-color);
  border: 1px solid var(--il-navy-10);
  border-radius: var(--il-radius-card);
  text-decoration: none;
  color: inherit;
  transition:
    box-shadow var(--il-dur-slow) var(--il-ease),
    transform var(--il-dur-slow) var(--il-ease);
}

.feature-card:hover {
  box-shadow: var(--il-shadow-feature-hover);
  transform: var(--il-lift-feature);
}

.feature-icon {
  display: flex;
  margin-bottom: var(--il-space-3);
  color: var(--il-orange);
}

.feature-title {
  margin: 0 0 var(--il-space-2);
  color: var(--il-navy);
  font-size: var(--il-fs-card-title);
  font-weight: var(--il-fw-semibold);
}

.feature-details {
  margin: 0;
  font-size: var(--il-fs-body);
  color: var(--il-text-body);
  opacity: 0.8;
  line-height: var(--il-lh-body);
}

@media (max-width: 900px) {
  .hero {
    grid-template-columns: 1fr;
    gap: var(--il-space-7);
    padding-bottom: var(--il-space-8);
  }

  .hero-logo {
    width: min(100%, 250px);
  }
}

@media (max-width: 768px) {
  /* el-main does not pad the screens (task 04), so keep the page padding here */
  .landing-page {
    padding: var(--il-page-padding);
  }

  .hero-title {
    max-width: none;
  }

  .hero-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-action {
    width: 100%;
  }
}
</style>
