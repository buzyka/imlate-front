<template>
  <div class="login-page">
    <el-card class="card login-card" shadow="never">
      <div class="login-brand">
        <img src="../assets/logo.png" alt="ImLate" class="login-logo" />
        <h2>ImLate Control Panel</h2>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @keyup.enter="submit">
        <el-form-item label="Username" prop="username">
          <el-input ref="usernameInput" v-model="form.username" placeholder="admin" clearable />
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            show-password
            autocomplete="current-password"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" :disabled="isDisabled" class="login-submit" @click="submit"
            >Login</el-button
          >
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { ElMessage } from 'element-plus'
import { loginErrorMessage, sanitizeRedirect } from '../features/auth-session.js'

const usernameInput = ref()

// After a tick: Element Plus attaches the input's focus listener after mount, and a focus before that
// leaves the field focused without its focus ring.
onMounted(async () => {
  await nextTick()
  usernameInput.value?.focus()
})

const form = reactive({ username: '', password: '' })
// On change only, not on blur: tabbing through the untouched form shows no errors (the Login button is
// disabled anyway). A field the user typed in and cleared shows its error at once; submit stays blocked
// until both fields have text.
const rules = {
  username: [{ required: true, message: 'Username is required', trigger: 'change' }],
  password: [{ required: true, message: 'Password is required', trigger: 'change' }],
}
const formRef = ref()
const loading = ref(false)
// Router and store
const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

//The Login button is automatically disabled.
const isDisabled = computed(() => {
  return !form.username || !form.password
})
// Submit function
const submit = async () => {
  if (!formRef.value) return
  // Prevent submission (including Enter key) when form is disabled or already loading
  if (isDisabled.value || loading.value) {
    return
  }
  try {
    const valid = await formRef.value.validate()
    // If validation fails, do not proceed or show a login error
    if (!valid) {
      return
    }
    loading.value = true
    await auth.login(form.username, form.password)
    const redirect = sanitizeRedirect(route.query.redirect)
    router.push(redirect)
  } catch (error) {
    // Element Plus may reject with `false` on validation failure; don't treat that as a login error
    if (error === false) {
      return
    }
    console.error(error)
    ElMessage.error(loginErrorMessage(error))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* No .page here: the card sits centred on the plain white page, as in the UI kit. */
.login-page {
  box-sizing: border-box;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--il-space-7);
}

.login-card {
  /* the kit's card body padding; no spacing token is 30px */
  --el-card-padding: 30px;
  box-sizing: border-box;
  width: 100%;
  max-width: 400px;
}

.login-submit {
  width: 100%;
}

.login-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--il-space-2);
  margin-bottom: var(--il-space-6);
}

.login-logo {
  width: 64px;
  height: 64px;
  object-fit: contain;
}

.login-brand h2 {
  margin: 0;
  text-align: center;
  font-size: var(--il-fs-h2);
  font-weight: var(--il-fw-semibold);
  color: var(--el-text-color-primary);
}

/* the button is the last row: no extra space under it */
.login-card :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}
</style>
