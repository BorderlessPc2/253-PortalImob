module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['babel-jest', { configFile: './babel.config.js' }],
    '^.+\\.jsx?$': 'babel-jest',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|@react-navigation|@babel|expo|react-native-worklets|react-native-reanimated|lucide|expo-modules)/)',
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.expo/',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^react-native$': '<rootDir>/__mocks__/react-native.js',
    '^firebase/app$': '<rootDir>/__mocks__/firebase.js',
    '^firebase/firestore$': '<rootDir>/__mocks__/firestore.js',
    '^firebase/auth$': '<rootDir>/__mocks__/auth.js',
  },
  collectCoverageFrom: [
    'src/**/*.{js,ts,tsx}',
    'functions/src/**/*.{js,ts}',
    '!src/**/*.d.ts',
    '!src/index.ts',
    '!src/App.tsx',
  ],
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],
};
