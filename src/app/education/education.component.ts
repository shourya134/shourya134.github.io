import { Component } from '@angular/core';

@Component({
  selector: 'app-education',
  templateUrl: './education.component.html',
  styleUrls: ['./education.component.css']
})
export class EducationComponent {
  educationList: Education[] = [
    {
      institute: 'Indian Institute of Technology',
      course: 'Specialization Certificate in Agentic System and Design',
      duration: 'Jan 2026 – Present',
      location: 'Roorkee, India',
      courses: [
        'Prompt engineering',
        'Workflow automation',
        'RAG',
        'Multi-agent Systems',
        'AI Governance'
      ]
    },
    {
      institute: "University of Toronto",
      course: 'B.Sc Computer Science And Mathematics',
      duration: 'Sept 2017 – Nov 2022',
      location: 'Toronto, ON',
      courses: [
        'Time Series Analysis',
        'Computational Physics',
        'Multi-variable Calculus',
        'Physics-based Animation',
        'Databases',
        'Machine Learning',
        'Data structures and algorithms',
        'Operating Systems',
        'Advanced Linear Algebra',
        'System Design'
      ]
    }
  ];

  constructor() {}

  ngOnInit(): void {}

}
interface Education {
  institute: string;
  course: string;
  duration: string;
  location: string;
  courses?: string[];
}
