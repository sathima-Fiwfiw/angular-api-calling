import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CallApi } from "./pages/call-api/call-api";

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CallApi],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('angular-api-calling');
}
