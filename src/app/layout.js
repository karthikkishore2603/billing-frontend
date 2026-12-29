import './globals.css';
import ThemeProvider from '@/components/layout/ThemeProvider';
import ShellClient from '@/components/layout/ShellClient';
import AntdProvider from '@/lib/AntdProvider';
import { CompanyProvider } from '@/context/CompanyContext';
import { App as AntApp } from 'antd';

export const metadata = {
  title: 'KBillings — GST Billing for Indian SMBs',
  description: 'Fast, offline-first GST billing software for Indian small businesses.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AntdProvider>
            <AntApp>
              <CompanyProvider>
                <ShellClient>
                  {children}
                </ShellClient>
              </CompanyProvider>
            </AntApp>
          </AntdProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
