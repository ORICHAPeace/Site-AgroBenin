export interface Owner {
  name: string;
  location: string;
  avatar: string;
  /** ID de l'utilisateur producteur — pour charger ses avis */
  userId: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  rating: number;
  price: string;
  priceRaw: string;
  stock: string;
  image: string;
  owner: Owner;
  /** ID interne Producteur (table Producteur) */
  producteurId: number;
  /** ID de la catégorie du produit — pour le filtre marketplace */
  categorieId: number;
  /** Quantité minimale de commande imposée par le producteur */
  qteMinCommande: number;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  image: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}