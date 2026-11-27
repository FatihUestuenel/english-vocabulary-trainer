import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface VocabularyEntry {
  id: number;
  word: string;
  translation: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class VocabularyService {
  private readonly apiUrl = 'http://localhost:3000/api/vocabulary';

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<VocabularyEntry[]> {
    return this.http.get<VocabularyEntry[]>(this.apiUrl);
  }

  add(word: string, translation: string): Observable<VocabularyEntry> {
    return this.http.post<VocabularyEntry>(this.apiUrl, { word, translation });
  }

  update(id: number, word: string, translation: string): Observable<VocabularyEntry> {
    return this.http.put<VocabularyEntry>(`${this.apiUrl}/${id}`, { word, translation });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
