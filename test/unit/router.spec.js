import router from '@/router'
import App from '@/App.vue'
import { shallowMount, createLocalVue, RouterLinkStub } from '@vue/test-utils'

describe('router', () => {
  const expected = {
    '/': 'read-only',
    '/attribute-change': 'one-way-data-binding',
    '/data-change': 'two-way-data-binding',
    '/ajax': 'ajax',
    '/ssr': 'ssr',
    '/methods': 'methods',
    '/events': 'events'
  }

  Object.keys(expected).forEach(path => {
    it(`resolves ${path} to ${expected[path]}`, () => {
      expect(router.resolve(path).route.name).toBe(expected[path])
    })
  })
})

describe('App', () => {
  it('renders a nav link for every route', () => {
    const w = shallowMount(App, { stubs: { RouterLink: RouterLinkStub, RouterView: true } })
    const targets = w.findAllComponents(RouterLinkStub).wrappers.map(l => l.props().to)
    expect(targets).toEqual(['/', '/attribute-change', '/data-change', '/ajax', '/ssr', '/methods', '/events'])
  })
})
