<template>
  <div class="market-ghost card-ghost placeholder" aria-hidden="true" />
</template>

<style scoped>
.market-ghost {
  --ghost-body: 192px;
}

@media (max-width: 767px) {
  .market-ghost {
    --ghost-body: 0px;
    height: 162px;
  }

  .market-ghost::before {
    display: none;
  }
}
</style>
