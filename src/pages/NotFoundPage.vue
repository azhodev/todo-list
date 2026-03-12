<template>
  <section class="not-found card">
    <h1>404</h1>
    <p class="subtle">Страница не найдена.</p>
    <RouterLink class="not-found__link" :to="{ name: 'tasks' }">Вернуться к задачам</RouterLink>
  </section>
</template>
