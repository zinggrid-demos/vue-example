import Vue from 'vue'

// <zing-grid> and its <zg-*> children are native custom elements, not Vue components.
Vue.config.ignoredElements = [/^zing-/, /^zg-/]
