// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs } from './Tabs.tsx';

afterEach(cleanup);

function Page() {
  const [tab, setTab] = useState<'content' | 'look' | 'rules'>('content');
  return (
    <Tabs
      label="Activity"
      value={tab}
      onChange={setTab}
      tabs={[
        { id: 'content', label: 'Content' },
        { id: 'look', label: 'Look', disabled: true },
        { id: 'rules', label: 'Rules' },
      ]}
    >
      Panel of {tab}
    </Tabs>
  );
}
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const current = () => screen.getByRole('tab', { selected: true }).textContent;

describe('Tabs', () => {
  it('connects each tab with its panel', () => {
    render(<Page />);
    expect(screen.getByRole('tabpanel', { name: 'Content' }).textContent).toBe('Panel of content');
    fireEvent.click(screen.getByRole('tab', { name: 'Rules' }));
    expect(screen.getByRole('tabpanel', { name: 'Rules' }).textContent).toBe('Panel of rules');
  });

  it('has one Tab stop and moves with the arrow keys past disabled tabs', () => {
    render(<Page />);
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    screen.getByRole('tab', { name: 'Content' }).focus();
    press('ArrowRight');
    expect(current()).toBe('Rules');
    expect(document.activeElement?.textContent).toBe('Rules');
    press('ArrowRight');
    expect(current()).toBe('Content');
    press('End');
    expect(current()).toBe('Rules');
  });

  it('follows the reading direction', () => {
    render(<div dir="rtl"><Page /></div>);
    screen.getByRole('tab', { name: 'Content' }).focus();
    press('ArrowLeft');
    expect(current()).toBe('Rules');
    press('ArrowRight');
    expect(current()).toBe('Content');
  });
});
