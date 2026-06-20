#!/usr/bin/env python3
import os
import re

def fix_page(file_path, item_name, state_name):
    if not os.path.exists(file_path):
        print(f"❌ Missing: {file_path}")
        return
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Check if already has state
    if f'useState<{state_name.capitalize()}[]>' in content:
        print(f"⏭️ Already fixed: {file_path}")
        return
    
    # Add AlertTriangle import
    if 'AlertTriangle' not in content and 'lucide-react' in content:
        content = content.replace(
            "import { ",
            "import { AlertTriangle, "
        )
    
    # Add state variables after existing useState
    new_state = f'''
  const [{state_name}, set{state_name.capitalize()}] = useState<{state_name.capitalize()}[]>([
    {{ id: '1', name: '{item_name} 1', status: 'active' }},
    {{ id: '2', name: '{item_name} 2', status: 'active' }},
    {{ id: '3', name: '{item_name} 3', status: 'paused' }},
  ]);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);

  const handleDelete{item_name.capitalize()} = (id: string) => {{
    set{state_name.capitalize()}({state_name}.filter(i => i.id !== id));
    setShowDeleteModal(null);
  }};
'''
    
    if 'useState' in content and state_name not in content:
        # Insert after first useState
        content = re.sub(
            r'(export default function \w+Page\(\) \{)',
            r'\1' + new_state,
            content,
            count=1,
            flags=re.DOTALL
        )
    
    # Add onClick to edit buttons
    content = re.sub(
        r'(<button className="btn btn-secondary"[^>]*>)(<Edit)',
        r'\1 onClick={() => alert(`تعديل`)} \2',
        content
    )
    
    # Add onClick to delete buttons
    content = re.sub(
        r'(<button className="btn btn-danger"[^>]*>)(<Trash2)',
        r'\1 onClick={() => setShowDeleteModal(item.id)} \2',
        content
    )
    
    # Fix the map function to use the state
    if 'mock' + state_name.capitalize() in content:
        content = content.replace('mock' + state_name.capitalize(), state_name)
    elif 'const ' + state_name + ' = ' not in content:
        content = re.sub(
            r'(\w+)\.map\(\(item\)',
            state_name + '.map((item)',
            content
        )
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"✅ Fixed: {file_path}")

# List of pages to fix
pages = [
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/categories/page.tsx', 'Category', 'categories'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/countries/page.tsx', 'Country', 'countries'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/episodes/page.tsx', 'Episode', 'episodes'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/languages/page.tsx', 'Language', 'languages'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/notifications/page.tsx', 'Notification', 'notifications'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/themes/page.tsx', 'Theme', 'themes'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/users/page.tsx', 'User', 'users'),
    ('web/dashboard/Dashboard/src/app/(dashboard)/dashboard/vip/page.tsx', 'Vip', 'vipPackages'),
]

for page_path, item_name, state_name in pages:
    fix_page(page_path, item_name, state_name)

print("\n✅ All pages processed!")
