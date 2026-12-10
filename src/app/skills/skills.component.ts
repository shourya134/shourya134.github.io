import { Component } from '@angular/core';

/** A named group of skills, shown as one row. */
interface SkillGroup {
  name: string;
  items: string[];
}

@Component({
  selector: 'app-skills',
  templateUrl: './skills.component.html',
  styleUrls: ['./skills.component.css']
})
export class SkillsComponent {
  // Every item below comes from the work and project descriptions elsewhere on this site.
  groups: SkillGroup[] = [
    { name: 'Languages', items: ['Python', 'Java', 'C / C++', 'C#', 'Kotlin', 'SQL', 'JavaScript'] },
    { name: 'Artificial Intelligence', items: ['PyTorch', 'scikit-learn', 'NLP', 'RAG pipelines', 'LLM safety evaluation'] },
    { name: 'Data', items: ['Pandas', 'NumPy', 'SciPy', 'Matplotlib', 'Power BI', 'NVivo'] },
    { name: 'Web and cloud', items: ['Angular', 'Angular Material', 'React', 'Node.js', 'Express', 'PostgreSQL', 'AWS EC2', 'HTML, CSS'] },
  ];
}
