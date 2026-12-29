'use client';

import { ConfigProvider } from 'antd';
import { antdTheme } from './antd-theme';

export default function AntdProvider({ children }) {
  return (
    <ConfigProvider theme={antdTheme}>
      {children}
    </ConfigProvider>
  );
}
