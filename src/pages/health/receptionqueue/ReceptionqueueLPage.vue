<template>
  <!-- which queue gives the tickets of each tab of the Reception Queue -->
  <q-page class="q-pa-sm">
    <s-auto-crud app="health" model="ReceptionQueue" :ignoreFields="ignoreFields" />
  </q-page>
</template>

<script setup>
const ignoreFields = ['created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at']
</script>
