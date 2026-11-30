import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import axios from 'axios';
import App from './App';
import store from './store';

jest.mock('axios', () => ({
  get: jest.fn(),
}));

jest.mock('@redux-devtools/extension', () => ({
  composeWithDevTools: (enhancer) => enhancer,
}));

test('renders the storefront and its empty product state', async () => {
  axios.get.mockResolvedValue({ data: [] });

  await act(async () => {
    render(
      <Provider store={store}>
        <App />
      </Provider>
    );
    await Promise.resolve();
  });

  expect(screen.getByText('ESQUARE / THE MARKETPLACE')).toBeInTheDocument();
  expect(await screen.findByText('No products are available right now.')).toBeInTheDocument();
});
