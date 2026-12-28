/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () => {
  const mockStore = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k) => (mockStore.has(k) ? mockStore.get(k) : null)),
      setItem: jest.fn(async (k, v) => {
        mockStore.set(k, v);
      }),
      removeItem: jest.fn(async (k) => {
        mockStore.delete(k);
      }),
      clear: jest.fn(async () => {
        mockStore.clear();
      }),
    },
  };
});

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    connected: false,
  })),
}));
