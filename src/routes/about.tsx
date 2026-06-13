// src/routes/about.tsx

export function meta() {
    return [
        { title: 'О нас' },
        { name: 'description', content: 'Информация о нас' },
    ];
}

export default function AboutPage() {
    return (
        <div>
            <h1>О нас</h1>
            <p>Это страница о компании.</p>
        </div>
    );
}
