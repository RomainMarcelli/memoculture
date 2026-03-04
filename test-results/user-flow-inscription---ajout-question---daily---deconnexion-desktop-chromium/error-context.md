# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e4]:
      - generic [ref=e5]:
        - paragraph [ref=e6]: MemoCulture
        - heading "Créer un compte" [level=1] [ref=e7]
        - paragraph [ref=e8]: Stockez et révisez votre culture générale.
      - generic [ref=e9]:
        - textbox "Nom (optionnel)" [ref=e10]: Utilisateur E2E
        - textbox "Email" [ref=e11]: e2e-user-1772560539068@example.com
        - textbox "Mot de passe (8+ caractères)" [ref=e12]: Test12345!
        - button "Créer le compte" [ref=e13] [cursor=pointer]
      - paragraph [ref=e14]:
        - text: Déjà inscrit ?
        - link "Se connecter" [ref=e15] [cursor=pointer]:
          - /url: /login
  - alert [ref=e16]
```