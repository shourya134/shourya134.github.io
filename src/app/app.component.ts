import { Component, OnInit } from '@angular/core';
import { ScrollService } from './services/scroll.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'my-app';

  constructor(private scroll: ScrollService) {}

  /** Starts smooth scrolling for the whole page. */
  ngOnInit(): void {
    this.scroll.init();
  }
}
