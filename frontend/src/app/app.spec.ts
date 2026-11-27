import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    history.replaceState(null, '', '/');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('English Vocabulary Trainer');
  });

  it('should show the vocabulary view first and switch views via the tabs', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

    expect(tabs.map((t) => t.textContent?.trim())).toEqual(['Vocabulary', 'Quiz', 'Documentation']);
    expect(root.querySelector('app-vocabulary-list')).not.toBeNull();

    tabs[1].click();
    await fixture.whenStable();
    expect(root.querySelector('app-quiz')).not.toBeNull();
    expect(root.querySelector('app-vocabulary-list')).toBeNull();

    tabs[2].click();
    await fixture.whenStable();
    expect(root.querySelector('app-docs')).not.toBeNull();
    expect(window.location.hash).toBe('#docs');
  });
});
