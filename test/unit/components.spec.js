import { vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import ReadOnly from '@/components/read_only.vue'
import OneWay from '@/components/one_way_data_binding.vue'
import TwoWay from '@/components/two_way_data_binding.vue'
import Methods from '@/components/methods.vue'
import Events from '@/components/events.vue'
import Ajax from '@/components/ajax.vue'
import SSR from '@/components/ssr.vue'

beforeAll(() => {
  // <zing-grid> API doesn't exist in jsdom; give every element a spy-able setData
  HTMLElement.prototype.setData = function() {}
})
beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}) })
afterEach(() => { vi.restoreAllMocks() })

describe('read_only', () => {
  it('passes the datastore to the grid on mount', () => {
    const setData = vi.spyOn(HTMLElement.prototype, 'setData').mockImplementation(() => {})
    const w = shallowMount(ReadOnly)
    expect(setData).toHaveBeenCalledWith([[1, 2, 3], [4, 5, 6]])
    expect(w.vm.datastore).toEqual([[1, 2, 3], [4, 5, 6]])
  })
})

describe('one_way_data_binding', () => {
  it('stringifies dataset[dataIndex] after mount (index 1 = dogs)', async () => {
    const w = shallowMount(OneWay)
    await w.vm.$nextTick()
    expect(JSON.parse(w.vm.stringData)).toHaveLength(5)
    expect(JSON.parse(w.vm.stringData)[0].breed).toBe('Chow Chow')
  })

  it('changeData toggles between datasets', async () => {
    const w = shallowMount(OneWay)
    await w.vm.$nextTick()
    w.vm.changeData()
    expect(w.vm.dataIndex).toBe(0)
    await w.vm.$nextTick()
    expect(JSON.parse(w.vm.stringData)).toEqual([[1, 2, 3], [4, 5, 6]])
    w.vm.changeData()
    expect(w.vm.dataIndex).toBe(1)
    await w.vm.$nextTick()
    expect(JSON.parse(w.vm.stringData)[0].breed).toBe('Chow Chow')
  })
})

describe('two_way_data_binding', () => {
  let w
  beforeEach(() => { w = shallowMount(TwoWay) })

  it('serializes datastore on mount', () => {
    expect(JSON.parse(w.vm.stringData)).toHaveLength(4)
  })

  it('dataChanged replaces the record at rowIndex', () => {
    w.vm.dataChanged({ detail: { ZGData: { rowIndex: 1, data: { breed: 'Pug', name: 'Potat', extra: 1 } } } })
    expect(w.vm.datastore[1]).toEqual({ breed: 'Pug', name: 'Potat' })
    expect(JSON.parse(w.vm.stringData)[1].name).toBe('Potat')
  })

  it('dataInsert appends a record', () => {
    w.vm.dataInsert({ detail: { ZGData: { data: { breed: 'Pug', name: 'Potat' } } } })
    expect(w.vm.datastore).toHaveLength(5)
    expect(JSON.parse(w.vm.stringData)[4]).toEqual({ breed: 'Pug', name: 'Potat' })
  })

  it('dataDelete removes the record by original index', () => {
    w.vm.dataDelete({ detail: { ZGData: { data: { nOriginalIndex: 0 } } } })
    expect(w.vm.datastore).toHaveLength(3)
    expect(w.vm.datastore[0].name).toBe('Rick')
  })

  it('registers grid event listeners that update data', () => {
    const grid = w.vm.$refs.twoWayGrid
    grid.dispatchEvent(new CustomEvent('data:recordinsert', {
      detail: { ZGData: { data: { breed: 'Lab', name: 'Max' } } }
    }))
    expect(w.vm.datastore).toHaveLength(5)
  })
})

describe('methods', () => {
  it('serializes dataset on mount', () => {
    const w = shallowMount(Methods)
    expect(JSON.parse(w.vm.stringData)).toHaveLength(5)
  })

  it('setPager / setCaption call the grid API', () => {
    const w = shallowMount(Methods)
    const grid = w.vm.$refs.methodGrid
    grid.setPager = vi.fn()
    grid.setCaption = vi.fn()
    w.setData({ pagerOn: true, captionText: 'Hi' })
    w.vm.setPager()
    w.vm.setCaption()
    expect(grid.setPager).toHaveBeenCalledWith(true)
    expect(grid.setCaption).toHaveBeenCalledWith('Hi')
  })

  it('pushes edited textarea data to the grid', async () => {
    const w = shallowMount(Methods)
    const grid = w.vm.$refs.methodGrid
    grid.setData = vi.fn()
    w.setData({ stringData: '[{"a":1}]' })
    await w.vm.$nextTick()
    expect(grid.setData).toHaveBeenCalledWith('[{"a":1}]')
  })

  it('clicking Set Caption button calls setCaption', () => {
    const w = mount(Methods)
    w.vm.$refs.methodGrid.setCaption = vi.fn()
    w.find('button').trigger('click')
    expect(w.vm.$refs.methodGrid.setCaption).toHaveBeenCalled()
  })
})

describe('events', () => {
  let w
  beforeEach(() => { w = shallowMount(Events) })

  it('stringifies data on mount', () => {
    expect(JSON.parse(w.vm.stringData)).toHaveLength(6)
  })

  it('logs events with target and data', () => {
    w.vm.logEvent({ type: 'cell:click', detail: { ZGTarget: { localName: 'zg-cell' }, ZGData: { a: 1 } } })
    expect(w.vm.eventText).toBe('cell:click from zg-cell\n{"a":1}\n\n')
  })

  it('logs events with data only', () => {
    w.vm.logEvent({ type: 'grid:pagechange', detail: { ZGData: { page: 2 } } })
    expect(w.vm.eventText).toBe('grid:pagechange from zing-grid \n{"page":2}\n\n')
  })

  it('logs events with no data', () => {
    w.vm.logEvent({ type: 'grid:ready', detail: {} })
    expect(w.vm.eventText).toBe('grid:ready from zing-grid \n\n')
  })

  it('renders the event log text', async () => {
    w.setData({ eventText: 'hello' })
    await w.vm.$nextTick()
    expect(w.find('#eventLog').text()).toBe('hello')
  })

  it('listens to grid events', () => {
    w.vm.$refs.eventGrid.dispatchEvent(new CustomEvent('grid:ready', { detail: {} }))
    expect(w.vm.eventText).toContain('grid:ready from zing-grid')
  })
})

describe('ajax', () => {
  const flush = () => new Promise(r => process.nextTick(r)).then(() => new Promise(r => process.nextTick(r)))

  beforeEach(() => { vi.useFakeTimers(); global.Headers = class { constructor(o) { this.o = o } } })
  afterEach(() => { vi.useRealTimers(); delete global.fetch; delete global.Headers })

  it('fetches shows and sets grid data after the delay', async () => {
    global.fetch = vi.fn(() => Promise.resolve({ status: 200, json: () => Promise.resolve({ shows: [{ id: 1 }] }) }))
    const setData = vi.spyOn(HTMLElement.prototype, 'setData').mockImplementation(() => {})
    shallowMount(Ajax)
    await flush()
    expect(fetch.mock.calls[0][0]).toBe('/static/shows.json')
    expect(setData).not.toHaveBeenCalled() // deliberately delayed 2s
    vi.advanceTimersByTime(2000)
    expect(setData).toHaveBeenCalledWith([{ id: 1 }])
  })

  it('does not set data when status is not 200', async () => {
    global.fetch = vi.fn(() => Promise.resolve({ status: 500 }))
    const setData = vi.spyOn(HTMLElement.prototype, 'setData').mockImplementation(() => {})
    shallowMount(Ajax)
    await flush()
    vi.advanceTimersByTime(5000)
    expect(setData).not.toHaveBeenCalled()
  })
})

describe('ssr', () => {
  it('mounts', () => {
    expect(shallowMount(SSR).exists()).toBe(true)
  })
})
