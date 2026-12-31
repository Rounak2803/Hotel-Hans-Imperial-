/**
 * HOTELPRO UNIFIED DATABASE AND STATE MANAGEMENT
 */

// Default Seed Data
const DEFAULT_USERS = [
  { username: 'admin', password: '123', role: 'admin', name: 'System Admin' },
  { username: 'manager', password: '123', role: 'manager', name: 'Duty Manager' },
  { username: 'cashier', password: '123', role: 'cashier', name: 'Cashier Head' },
  { username: 'kitchen', password: '123', role: 'kitchen', name: 'Head Chef' }
];

const DEFAULT_PRODUCTS = [
  // --- Food Items (isBar: false) ---
  // Rice
  { id: '1001', name: 'Jeera Rice (Full)', category: 'Rice', price: 120, emoji: '🍚', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1002', name: 'Jeera Rice (Half)', category: 'Rice', price: 60, emoji: '🍚', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1003', name: 'Plain Rice (Full)', category: 'Rice', price: 90, emoji: '🍚', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1004', name: 'Plain Rice (Half)', category: 'Rice', price: 50, emoji: '🍚', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1005', name: 'Masala Rice (Full)', category: 'Rice', price: 150, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1006', name: 'Masala Rice (Half)', category: 'Rice', price: 80, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1007', name: 'Veg Biryani (Full)', category: 'Rice', price: 150, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1008', name: 'Veg Biryani (Half)', category: 'Rice', price: 80, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1009', name: 'Veg Pulao (Full)', category: 'Rice', price: 160, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1010', name: 'Veg Pulao (Half)', category: 'Rice', price: 90, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1011', name: 'Dal Khichdi (Full)', category: 'Rice', price: 140, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1012', name: 'Dal Khichdi (Half)', category: 'Rice', price: 70, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1013', name: 'Butter Dal Khichdi (Full)', category: 'Rice', price: 140, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1014', name: 'Butter Dal Khichdi (Half)', category: 'Rice', price: 70, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1015', name: 'Egg Biryani (Full)', category: 'Rice', price: 140, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1016', name: 'Egg Biryani (Half)', category: 'Rice', price: 70, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1017', name: 'Chicken Biryani (Full)', category: 'Rice', price: 150, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1018', name: 'Chicken Biryani (Half)', category: 'Rice', price: 80, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1019', name: 'Rajma Rice (Full)', category: 'Rice', price: 140, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1020', name: 'Rajma Rice (Half)', category: 'Rice', price: 70, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1021', name: 'Mutton Biryani (Full)', category: 'Rice', price: 250, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1022', name: 'Mutton Biryani (Half)', category: 'Rice', price: 130, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1023', name: 'Fish Biryani Katla', category: 'Rice', price: 180, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1024', name: 'Paneer Fried Rice', category: 'Rice', price: 160, emoji: '🍛', isBar: false, stock: 100, unit: 'Portion' },

  // Roti
  { id: '1025', name: 'Bajri Bhakri', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1026', name: 'Jowar Bhakri', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1027', name: 'Chapati', category: 'Roti', price: 15, emoji: '🫓', isBar: false, stock: 200, unit: 'Piece' },
  { id: '1028', name: 'Phulka', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1029', name: 'Paratha Fry', category: 'Roti', price: 30, emoji: '🫓', isBar: false, stock: 100, unit: 'Piece' },
  { id: '1030', name: 'Tawa Paratha', category: 'Roti', price: 25, emoji: '🫓', isBar: false, stock: 100, unit: 'Piece' },
  { id: '1031', name: 'Garlic Roti', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 120, unit: 'Piece' },
  { id: '1032', name: 'Tandoor Paratha', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 100, unit: 'Piece' },
  { id: '1033', name: 'Lachha Paratha', category: 'Roti', price: 25, emoji: '🫓', isBar: false, stock: 100, unit: 'Piece' },
  { id: '1034', name: 'Tandoor Roti Butter', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1035', name: 'Tandoor Roti', category: 'Roti', price: 12, emoji: '🫓', isBar: false, stock: 180, unit: 'Piece' },
  { id: '1036', name: 'Butter Chapati', category: 'Roti', price: 20, emoji: '🫓', isBar: false, stock: 200, unit: 'Piece' },
  { id: '1037', name: 'Aloo Paratha', category: 'Roti', price: 80, emoji: '🫓', isBar: false, stock: 80, unit: 'Piece' },
  { id: '1038', name: 'Gobi Paratha', category: 'Roti', price: 80, emoji: '🫓', isBar: false, stock: 80, unit: 'Piece' },

  // Non-Veg Starter
  { id: '1039', name: 'Chicken Kentucky', category: 'Non-Veg Starter', price: 150, emoji: '🍗', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1040', name: 'Chicken Chatpata', category: 'Non-Veg', price: 160, emoji: '🍗', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1041', name: 'Chicken Fry', category: 'Non-Veg', price: 150, emoji: '🍗', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1042', name: 'Tandoori Chicken', category: 'Non-Veg Starter', price: 800, emoji: '🍗', isBar: false, stock: 50, unit: 'Portion' },
  { id: '1043', name: 'Dum Murgh', category: 'Non-Veg', price: 800, emoji: '🍗', isBar: false, stock: 50, unit: 'Portion' },
  { id: '1044', name: 'Chicken Chilli', category: 'Non-Veg Starter', price: 160, emoji: '🍗', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1045', name: 'Chicken Lollipop', category: 'Non-Veg Starter', price: 160, emoji: '🍗', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1046', name: 'Chicken Kabab', category: 'Non-Veg Starter', price: 160, emoji: '🍢', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1047', name: 'Chicken Seekh Kabab', category: 'Non-Veg Starter', price: 160, emoji: '🍢', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1048', name: 'Chicken Thecha', category: 'Non-Veg Starter', price: 170, emoji: '🍗', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1049', name: 'Mutton Kentucky', category: 'Non-Veg Starter', price: 250, emoji: '🥩', isBar: false, stock: 60, unit: 'Portion' },
  { id: '1050', name: 'Mutton Fry', category: 'Non-Veg', price: 250, emoji: '🥩', isBar: false, stock: 65, unit: 'Portion' },
  { id: '1051', name: 'Mutton Kabab', category: 'Non-Veg Starter', price: 250, emoji: '🍢', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1052', name: 'Mutton Roast', category: 'Non-Veg', price: 250, emoji: '🥩', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1053', name: 'Mutton Chilli', category: 'Non-Veg Starter', price: 260, emoji: '🥩', isBar: false, stock: 60, unit: 'Portion' },
  { id: '1054', name: 'Mutton Thecha', category: 'Non-Veg Starter', price: 250, emoji: '🥩', isBar: false, stock: 65, unit: 'Portion' },
  { id: '1055', name: 'Mutton Korma', category: 'Non-Veg', price: 280, emoji: '🍛', isBar: false, stock: 50, unit: 'Portion' },
  { id: '1056', name: 'Mutton Dikka', category: 'Non-Veg Starter', price: 260, emoji: '🍢', isBar: false, stock: 55, unit: 'Portion' },
  { id: '1057', name: 'Mutton Katki', category: 'Non-Veg', price: 250, emoji: '🥩', isBar: false, stock: 60, unit: 'Portion' },
  { id: '1058', name: 'Mutton Soup', category: 'Non-Veg', price: 100, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1059', name: 'Chicken Soup', category: 'Non-Veg', price: 80, emoji: '🥣', isBar: false, stock: 120, unit: 'Portion' },
  { id: '1060', name: 'Fish Soup', category: 'Non-Veg', price: 80, emoji: '🥣', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1061', name: 'Chicken Pahadi Kabab', category: 'Non-Veg Starter', price: 150, emoji: '🍢', isBar: false, stock: 75, unit: 'Portion' },

  // Veg Starter
  { id: '1062', name: 'Masala Papad', category: 'Veg Starter', price: 30, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1063', name: 'Fry Papad', category: 'Veg Starter', price: 25, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1064', name: 'Roast Papad', category: 'Veg Starter', price: 20, emoji: '🫓', isBar: false, stock: 150, unit: 'Piece' },
  { id: '1065', name: 'Nagli Papad', category: 'Veg Starter', price: 30, emoji: '🫓', isBar: false, stock: 120, unit: 'Piece' },
  { id: '1066', name: 'Veg Manchurian Dry', category: 'Veg Starter', price: 120, emoji: '🥦', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1067', name: 'Gobi Manchurian', category: 'Veg Starter', price: 120, emoji: '🥦', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1068', name: 'Chana Fry', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1069', name: 'Chana Kentucky', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1070', name: 'Garlic Chana', category: 'Veg Starter', price: 120, emoji: '🍢', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1071', name: 'Matki Fry', category: 'Veg Starter', price: 100, emoji: '🥦', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1072', name: 'Lasun Fry', category: 'Veg Starter', price: 100, emoji: '🧄', isBar: false, stock: 95, unit: 'Portion' },
  { id: '1073', name: 'Matki Pakoda', category: 'Veg Starter', price: 100, emoji: '🍟', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1074', name: 'Gobi Pakoda', category: 'Veg Starter', price: 100, emoji: '🍟', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1075', name: 'Kanda Pakoda', category: 'Veg Starter', price: 100, emoji: '🍟', isBar: false, stock: 110, unit: 'Portion' },
  { id: '1076', name: 'Boiled Peanuts', category: 'Veg Starter', price: 50, emoji: '🥜', isBar: false, stock: 150, unit: 'Portion' },
  { id: '1077', name: 'Soyabean Chilli', category: 'Veg Starter', price: 120, emoji: '🥦', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1078', name: 'Gobi Chilli', category: 'Veg Starter', price: 120, emoji: '🥦', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1079', name: 'Soyabean Kentucky', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1080', name: 'Soyabean Fry', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1081', name: 'Shevga Kentucky', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1082', name: 'Shevga Fry', category: 'Veg Starter', price: 100, emoji: '🍢', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1083', name: 'Veg Manchow Soup', category: 'Veg Starter', price: 120, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1084', name: 'Tomato Soup', category: 'Veg Starter', price: 120, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1085', name: 'Veg Corn Soup', category: 'Veg Starter', price: 120, emoji: '🥣', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1086', name: 'Shevga Soup', category: 'Veg Starter', price: 100, emoji: '🥣', isBar: false, stock: 95, unit: 'Portion' },
  { id: '1087', name: 'Veg Soup Mix', category: 'Veg Starter', price: 120, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1088', name: 'Hot & Sour Soup', category: 'Veg Starter', price: 130, emoji: '🥣', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1089', name: 'Veg Hakka Noodle', category: 'Veg Starter', price: 120, emoji: '🍝', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1090', name: 'Finger Chips', category: 'Veg Starter', price: 100, emoji: '🍟', isBar: false, stock: 120, unit: 'Portion' },
  { id: '1091', name: 'Paneer Pakoda', category: 'Veg Starter', price: 160, emoji: '🍟', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1092', name: 'Masala Peanuts', category: 'Veg Starter', price: 50, emoji: '🥜', isBar: false, stock: 150, unit: 'Portion' },
  { id: '1093', name: 'Hara Bhara Kabab', category: 'Veg Starter', price: 150, emoji: '🍢', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1094', name: 'Paneer Chilli', category: 'Veg Starter', price: 150, emoji: '🍢', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1095', name: 'Paneer Kentucky', category: 'Veg Starter', price: 150, emoji: '🍢', isBar: false, stock: 80, unit: 'Portion' },

  // Veg Main Course
  { id: '1096', name: 'Tawa Besan', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1097', name: 'Shengdana Besan', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1098', name: 'Shingori Amti', category: 'Veg', price: 140, emoji: '🥣', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1099', name: 'Paneer Kali Mirchi', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1100', name: 'Veg Manchurian (Main)', category: 'Veg', price: 140, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1101', name: 'Mix Veg', category: 'Veg', price: 140, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1102', name: 'Palak Paneer', category: 'Veg', price: 140, emoji: '🍲', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1103', name: 'Paneer Masala', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 95, unit: 'Portion' },
  { id: '1104', name: 'Paneer Tikka Masala', category: 'Veg', price: 160, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1105', name: 'Paneer Pasanda', category: 'Veg', price: 250, emoji: '🍲', isBar: false, stock: 50, unit: 'Portion' },
  { id: '1106', name: 'Shahi Paneer', category: 'Veg', price: 160, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1107', name: 'Paneer Kofta', category: 'Veg', price: 160, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1108', name: 'Malai Kofta', category: 'Veg', price: 160, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1109', name: 'Paneer Angara', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1110', name: 'Paneer Hariyali (Main)', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1111', name: 'Paneer Maratha', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1112', name: 'Veg Maratha', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1113', name: 'Paneer Hyderabadi', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1114', name: 'Veg Tiranga', category: 'Veg', price: 180, emoji: '🍲', isBar: false, stock: 60, unit: 'Portion' },
  { id: '1115', name: 'Paneer Lababdar', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1116', name: 'Malai Paneer', category: 'Veg', price: 160, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1117', name: 'Paneer Kolhapuri', category: 'Veg', price: 180, emoji: '🍲', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1118', name: 'Kaju Curry', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1119', name: 'Kaju Masala', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1120', name: 'Kaju Paneer Mix Masala', category: 'Veg', price: 170, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1121', name: 'Veg Bhuna', category: 'Veg', price: 180, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1122', name: 'Mushroom Kadai', category: 'Veg', price: 200, emoji: '🍲', isBar: false, stock: 65, unit: 'Portion' },
  { id: '1123', name: 'Mushroom Curry', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1124', name: 'Mushroom Masala', category: 'Veg', price: 150, emoji: '🍲', isBar: false, stock: 70, unit: 'Portion' },
  { id: '1125', name: 'Shev Bhaji', category: 'Veg', price: 100, emoji: '🍲', isBar: false, stock: 120, unit: 'Portion' },
  { id: '1126', name: 'Dal Fry', category: 'Veg', price: 100, emoji: '🥣', isBar: false, stock: 150, unit: 'Portion' },
  { id: '1127', name: 'Dal Tadka', category: 'Veg', price: 120, emoji: '🥣', isBar: false, stock: 150, unit: 'Portion' },
  { id: '1128', name: 'Shahi Dal Fry', category: 'Veg', price: 140, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1129', name: 'Butter Dal Fry', category: 'Veg', price: 140, emoji: '🥣', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1130', name: 'Dal Makhani', category: 'Veg', price: 140, emoji: '🥣', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1131', name: 'Shev Tomato', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1132', name: 'Dudh Shev Bhaji', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1133', name: 'Baingan Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1134', name: 'Baingan Fry', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1135', name: 'Baingan Bharta', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1136', name: 'Aloo Matar', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1137', name: 'Aloo Bhaji', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 110, unit: 'Portion' },
  { id: '1138', name: 'Dum Aloo', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1139', name: 'Aloo Thecha', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 75, unit: 'Portion' },
  { id: '1140', name: 'Shevga Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1141', name: 'Shevga Fry', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1142', name: 'Shevga Mix', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },
  { id: '1143', name: 'Shevga Kolhapuri', category: 'Veg', price: 130, emoji: '🍲', isBar: false, stock: 85, unit: 'Portion' },
  { id: '1144', name: 'Green Peas Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1145', name: 'Chana Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1146', name: 'Aloo Palak', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 95, unit: 'Portion' },
  { id: '1147', name: 'Plain Palak', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 95, unit: 'Portion' },
  { id: '1148', name: 'Gobi Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1149', name: 'Aloo Gobi Mix Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1150', name: 'Bhendi Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1151', name: 'Bhendi Fry', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 100, unit: 'Portion' },
  { id: '1152', name: 'Methi Masala', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 110, unit: 'Portion' },
  { id: '1153', name: 'Malai Methi', category: 'Veg', price: 140, emoji: '🍲', isBar: false, stock: 80, unit: 'Portion' },
  { id: '1154', name: 'Lasun Methi', category: 'Veg', price: 120, emoji: '🍲', isBar: false, stock: 90, unit: 'Portion' },

  // --- Bar Items (isBar: true) ---
  { id: '201', name: 'Kingfisher Premium Beer', category: 'Beer', price: 180, emoji: '🍺', isBar: true, stock: 120, counterStock: 0, unit: 'Bottle', bottleSizeMl: 650 },
  { id: '202', name: 'Old Monk Rum', category: 'Rum', price: 110, emoji: '🥃', isBar: true, stock: 90, counterStock: 0, unit: 'Bottle', bottleSizeMl: 750, pegPrice30ml: 110 },
  { id: '203', name: 'Royal Challenge Whisky', category: 'Whisky', price: 140, emoji: '🥃', isBar: true, stock: 75, counterStock: 0, unit: 'Bottle', bottleSizeMl: 750, pegPrice30ml: 140 },
  { id: '204', name: 'Smirnoff Vodka', category: 'Vodka', price: 150, emoji: '🍸', isBar: true, stock: 80, counterStock: 0, unit: 'Bottle', bottleSizeMl: 750, pegPrice30ml: 150 },
  { id: '205', name: 'Mojito Cocktail', category: 'Cocktail', price: 250, emoji: '🍹', isBar: true, stock: 50, counterStock: 0, unit: 'Glass', bottleSizeMl: 750 },
  { id: '206', name: 'Teacher\'s Highland Cream', category: 'Whisky', price: 220, emoji: '🥃', isBar: true, stock: 45, counterStock: 0, unit: 'Bottle', bottleSizeMl: 750, pegPrice30ml: 220 },
  { id: '207', name: 'Budweiser Mild Beer', category: 'Beer', price: 210, emoji: '🍺', isBar: true, stock: 100, counterStock: 0, unit: 'Bottle', bottleSizeMl: 650 },
  { id: '208', name: 'Red Wine (Sula)', category: 'Wine', price: 280, emoji: '🍷', isBar: true, stock: 30, counterStock: 0, unit: 'Bottle', bottleSizeMl: 750, pegPrice30ml: 280 }
];

const DEFAULT_TABLES = [
  { id: 1, number: 'Table 1', capacity: 2, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 2, number: 'Table 2', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 3, number: 'Table 3', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 4, number: 'Table 4', capacity: 6, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 5, number: 'Table 5', capacity: 2, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 6, number: 'Table 6', capacity: 8, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 7, number: 'Table 7', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 8, number: 'Table 8', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 9, number: 'Table 9', capacity: 6, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 10, number: 'Table 10', capacity: 10, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 11, number: 'Table 11 (AC)', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 12, number: 'Table 12 (AC)', capacity: 4, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 13, number: 'Table 13 (AC)', capacity: 6, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 14, number: 'Table 14 (AC)', capacity: 6, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 15, number: 'Table 15 (AC)', capacity: 12, status: 'available', waiter: '', time: '', amount: 0 },
  { id: 16, number: 'Counter', capacity: 1, status: 'available', waiter: '', time: '', amount: 0 }
];

// Ordered keyboard shortcuts for floor tables: 1-9, 0, then QWERTY keys
const TABLE_SHORTCUT_KEYS = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
  'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P',
  'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L',
  'Z', 'X', 'C', 'V', 'B', 'N', 'M'
];

const getTableSortOrder = (table) => {
  const label = String((table && table.number) || '').trim();
  if (label.toLowerCase() === 'counter') return Number.MAX_SAFE_INTEGER;
  const match = label.match(/\d+/);
  if (match) return parseInt(match[0], 10);
  const numericId = Number(table && table.id);
  return Number.isFinite(numericId) ? numericId : Number.MAX_SAFE_INTEGER - 1;
};

const sortTables = (tables) => {
  if (!Array.isArray(tables)) return [];
  return [...tables].sort((a, b) => {
    const orderA = getTableSortOrder(a);
    const orderB = getTableSortOrder(b);
    if (orderA !== orderB) return orderA - orderB;
    const idA = Number(a && a.id);
    const idB = Number(b && b.id);
    if (Number.isFinite(idA) && Number.isFinite(idB) && idA !== idB) return idA - idB;
    return String((a && a.number) || '').localeCompare(String((b && b.number) || ''), undefined, { numeric: true });
  });
};

const parseOrderTimestampSeconds = (ts) => {
  const raw = String(ts || '').trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const seconds = match[3] ? parseInt(match[3], 10) : 0;
  const meridiem = match[4] ? match[4].toLowerCase() : '';
  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
    return Number.MAX_SAFE_INTEGER;
  }
  return hours * 3600 + minutes * 60 + seconds;
};

const sortOrders = (orders, descending = false) => {
  if (!Array.isArray(orders)) return [];
  const dir = descending ? -1 : 1;
  return [...orders].sort((a, b) => {
    const dateA = String(a?.date || '');
    const dateB = String(b?.date || '');
    if (dateA !== dateB) {
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateA.localeCompare(dateB) * dir;
    }

    const timeA = parseOrderTimestampSeconds(a?.timestamp);
    const timeB = parseOrderTimestampSeconds(b?.timestamp);
    if (timeA !== timeB) {
      if (timeA === Number.MAX_SAFE_INTEGER) return 1;
      if (timeB === Number.MAX_SAFE_INTEGER) return -1;
      return (timeA - timeB) * dir;
    }

    const msA = Number.isFinite(Number(a?.createdAtMs)) ? Number(a.createdAtMs) : null;
    const msB = Number.isFinite(Number(b?.createdAtMs)) ? Number(b.createdAtMs) : null;
    if (msA !== msB) {
      if (msA === null) return 1;
      if (msB === null) return -1;
      return (msA - msB) * dir;
    }

    return String(a?.id || '').localeCompare(String(b?.id || ''), undefined, { numeric: true }) * dir;
  });
};

// Physical waiters list for assignment dropdown
const PHYSICAL_WAITERS = ['Suresh', 'Ramu', 'Gopal', 'Naresh', 'Deepak'];

// Keys that belong to one browser tab only and must not sync to Firestore
const SYNC_EXCLUDED_KEYS = new Set([
  'session_user',
  'api_token',
  'theme',
  'seeded',
  'seeded_v3',
  'seeded_v4',
  'seeded_v5',
  'seeded_v6',
  'analytics_totals',
  'daily_summaries',
  'audit_logs'
]);

const DIAGNOSTICS_ROLLUP_KEYS = new Set([
  'orders',
  'accounting',
  'excise_closing',
  'kots',
  'tables',
  'inventory_logs',
  'supplier_logs',
  'hotel_settings',
  'business_date'
]);

const _dirtyKeys = new Set();
let _syncTimer = null;
let _syncInFlight = false;
let _lastSyncStatus = {
  backend: 'firebase',
  state: 'idle',
  message: ''
};

function _safeNonNeg(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

function _safeSigned(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(n * 100) / 100;
}

function _safeDateStr(raw) {
  const s = String(raw ?? '').trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function _splitOrderFoodBar(order) {
  const total = _safeNonNeg(order?.total, 0);
  const items = Array.isArray(order?.items) ? order.items : [];
  if (!items.length) return { food: total, bar: 0 };
  let rawFood = 0;
  let rawBar = 0;
  items.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const amt = _safeNonNeg(item.price, 0) * _safeNonNeg(item.qty ?? 1, 0);
    if (item.isBar) rawBar += amt;
    else rawFood += amt;
  });
  const rawSum = rawFood + rawBar;
  if (rawSum <= 0) return { food: total, bar: 0 };
  const bar = _safeNonNeg(total * (rawBar / rawSum), 0);
  const food = _safeNonNeg(Math.max(0, total - bar), 0);
  return { food, bar };
}

function _classifyMode(mode) {
  const m = String(mode || '').toLowerCase();
  if (m.includes('cash')) return 'cash';
  if (m.includes('upi') || m.includes('gpay') || m.includes('phonepe') || m.includes('paytm') || m.includes('qr')) return 'upi';
  if (m.includes('card') || m.includes('pos') || m.includes('credit') || m.includes('debit')) return 'card';
  return 'other';
}

// Helper to load/save database keys
const db = {
  get: (key, defaultVal) => {
    try {
      const val = localStorage.getItem(`hotelpro_${key}`);
      return val ? JSON.parse(val) : defaultVal;
    } catch (e) {
      console.error('LocalStorage Read Error:', e);
      return defaultVal;
    }
  },
  set: (key, val, skipBackup = false) => {
    try {
      localStorage.setItem(`hotelpro_${key}`, JSON.stringify(val));
      if (!skipBackup && !SYNC_EXCLUDED_KEYS.has(key) && !key.startsWith('state_') && !key.startsWith('draft_items_')) {
        db.queueFirebaseSync(key);
      }
    } catch (e) {
      console.error('LocalStorage Write Error:', e);
    }
  },
  isSyncBusy: () => Boolean(_syncTimer || _syncInFlight || _dirtyKeys.size > 0),
  getLastSyncStatus: () => (
    window.firebaseSync && typeof window.firebaseSync.getStatus === 'function'
      ? window.firebaseSync.getStatus()
      : { ..._lastSyncStatus }
  ),
  collectSnapshot: () => {
    const backupData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('hotelpro_')) continue;
      const cleanKey = key.replace('hotelpro_', '');
      if (SYNC_EXCLUDED_KEYS.has(cleanKey) || cleanKey.startsWith('state_') || cleanKey.startsWith('draft_items_')) continue;
      try {
        backupData[cleanKey] = JSON.parse(localStorage.getItem(key));
      } catch (err) {
        console.warn('Skipping unreadable key during snapshot:', cleanKey, err);
      }
    }
    return backupData;
  },
  queueFirebaseSync: (key) => {
    _dirtyKeys.add(key);
    if (_syncTimer) clearTimeout(_syncTimer);
    // Coalesce rapid multi-key operations (e.g., bill settlement) into one clean sync wave
    _syncTimer = setTimeout(() => {
      _syncTimer = null;
      db.flushFirebaseSync();
    }, 300);
  },
  computeLocalDiagnostics: () => {
    const orders = Array.isArray(db.get('orders', [])) ? db.get('orders', []) : [];
    const accounting = Array.isArray(db.get('accounting', [])) ? db.get('accounting', []) : [];
    const excise = Array.isArray(db.get('excise_closing', [])) ? db.get('excise_closing', []) : [];
    const kots = Array.isArray(db.get('kots', [])) ? db.get('kots', []) : [];
    const tables = Array.isArray(db.get('tables', [])) ? db.get('tables', []) : [];
    const inventoryLogs = Array.isArray(db.get('inventory_logs', [])) ? db.get('inventory_logs', []) : [];
    const supplierLogs = Array.isArray(db.get('supplier_logs', [])) ? db.get('supplier_logs', []) : [];

    const dayMap = new Map();
    const ensureDay = (rawDate) => {
      const d = _safeDateStr(rawDate);
      if (!dayMap.has(d)) {
        dayMap.set(d, {
          date: d,
          totalRevenue: 0,
          foodRevenue: 0,
          barRevenue: 0,
          totalSubtotal: 0,
          totalTax: 0,
          billCount: 0,
          avgBillValue: 0,
          cashTotal: 0,
          upiTotal: 0,
          cardTotal: 0,
          otherTotal: 0,
          expenseTotal: 0,
          creditTotal: 0,
          netCashFlow: 0,
          exciseTotal: 0,
          kotCount: 0
        });
      }
      return dayMap.get(d);
    };

    let totalRevenue = 0;
    let foodRevenue = 0;
    let barRevenue = 0;
    let totalSubtotal = 0;
    let totalTax = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;
    let otherTotal = 0;
    let lastBillId = '';
    let lastBusinessDate = '';

    orders.forEach((order) => {
      const day = ensureDay(order?.date);
      const total = _safeNonNeg(order?.total, 0);
      const subtotal = _safeNonNeg(order?.subtotal, total);
      const tax = _safeNonNeg(order?.tax, 0);
      const { food, bar } = _splitOrderFoodBar(order);
      const mode = _classifyMode(order?.paymentMode);

      totalRevenue += total;
      foodRevenue += food;
      barRevenue += bar;
      totalSubtotal += subtotal;
      totalTax += tax;

      day.totalRevenue += total;
      day.foodRevenue += food;
      day.barRevenue += bar;
      day.totalSubtotal += subtotal;
      day.totalTax += tax;
      day.billCount += 1;

      if (mode === 'cash') { cashTotal += total; day.cashTotal += total; }
      else if (mode === 'upi') { upiTotal += total; day.upiTotal += total; }
      else if (mode === 'card') { cardTotal += total; day.cardTotal += total; }
      else { otherTotal += total; day.otherTotal += total; }

      const bDate = _safeDateStr(order?.date);
      if (!lastBusinessDate || bDate >= lastBusinessDate) {
        lastBusinessDate = bDate;
        lastBillId = String(order?.id || lastBillId).slice(0, 80);
      }
    });

    let totalExpenses = 0;
    let totalCredits = 0;
    accounting.forEach((entry) => {
      const day = ensureDay(entry?.date);
      const amt = _safeNonNeg(entry?.amount, 0);
      if (entry?.type === 'debit') {
        totalExpenses += amt;
        day.expenseTotal += amt;
      } else {
        totalCredits += amt;
        day.creditTotal += amt;
      }
    });

    let totalExciseSale = 0;
    excise.forEach((entry) => {
      const day = ensureDay(entry?.date);
      const sale = _safeNonNeg(entry?.totalSale, 0);
      totalExciseSale += sale;
      day.exciseTotal += sale;
    });

    let pendingKotCount = 0;
    kots.forEach((kot) => {
      const day = ensureDay(kot?.date);
      day.kotCount += 1;
      if (kot?.status === 'pending' || kot?.status === 'cooking' || kot?.status === 'ready') {
        pendingKotCount += 1;
      }
    });

    const occupiedTableCount = tables.filter((t) => t?.status === 'occupied' || t?.status === 'payment_due').length;
    const totalBills = orders.length;
    const nowIso = new Date().toISOString();

    const totals = {
      totalRevenue: _safeNonNeg(totalRevenue),
      foodRevenue: _safeNonNeg(foodRevenue),
      barRevenue: _safeNonNeg(barRevenue),
      totalSubtotal: _safeNonNeg(totalSubtotal),
      totalTax: _safeNonNeg(totalTax),
      totalBills,
      avgBillValue: _safeNonNeg(totalBills > 0 ? totalRevenue / totalBills : 0),
      cashTotal: _safeNonNeg(cashTotal),
      upiTotal: _safeNonNeg(upiTotal),
      cardTotal: _safeNonNeg(cardTotal),
      otherTotal: _safeNonNeg(otherTotal),
      totalExpenses: _safeNonNeg(totalExpenses),
      totalCredits: _safeNonNeg(totalCredits),
      netBalance: _safeSigned(totalCredits - totalExpenses),
      totalExciseSale: _safeNonNeg(totalExciseSale),
      totalKots: kots.length,
      pendingKotCount,
      occupiedTableCount,
      totalInventoryLogs: inventoryLogs.length,
      totalSupplierLogs: supplierLogs.length,
      totalAccountingLogs: accounting.length,
      totalExciseLogs: excise.length,
      lastBillId,
      lastBusinessDate: lastBusinessDate || _safeDateStr(db.get('business_date', null)),
      updatedAt: nowIso,
      source: 'demo_local'
    };

    const dailySummaries = Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        ...d,
        totalRevenue: _safeNonNeg(d.totalRevenue),
        foodRevenue: _safeNonNeg(d.foodRevenue),
        barRevenue: _safeNonNeg(d.barRevenue),
        totalSubtotal: _safeNonNeg(d.totalSubtotal),
        totalTax: _safeNonNeg(d.totalTax),
        avgBillValue: _safeNonNeg(d.billCount > 0 ? d.totalRevenue / d.billCount : 0),
        cashTotal: _safeNonNeg(d.cashTotal),
        upiTotal: _safeNonNeg(d.upiTotal),
        cardTotal: _safeNonNeg(d.cardTotal),
        otherTotal: _safeNonNeg(d.otherTotal),
        expenseTotal: _safeNonNeg(d.expenseTotal),
        creditTotal: _safeNonNeg(d.creditTotal),
        netCashFlow: _safeSigned(d.creditTotal - d.expenseTotal),
        exciseTotal: _safeNonNeg(d.exciseTotal),
        updatedAt: nowIso
      }));

    return { totals, dailySummaries };
  },
  getLocalDiagnostics: () => db.get('analytics_totals', null),
  getLocalAuditLogs: () => {
    const logs = db.get('audit_logs', []);
    return Array.isArray(logs) ? logs : [];
  },
  appendLocalAuditLog: (action, summary, amount = null) => {
    try {
      const existing = db.getLocalAuditLogs();
      const user = window.STATE?.currentUser || db.get('session_user', null);
      const entry = {
        id: `LLOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        action: String(action || 'diagnostics_sync').slice(0, 64),
        summary: String(summary || 'Diagnostics synced locally').slice(0, 300),
        actor: user ? (user.email || user.username || user.name || 'demo') : 'demo',
        role: user?.role || 'local',
        date: _safeDateStr(db.get('business_date', null)),
        createdAt: new Date().toISOString()
      };
      if (amount !== null && Number.isFinite(Number(amount)) && Number(amount) >= 0) {
        entry.amount = _safeNonNeg(amount, 0);
      }
      const next = [entry, ...existing].slice(0, 100);
      localStorage.setItem('hotelpro_audit_logs', JSON.stringify(next));
      return entry;
    } catch {
      return null;
    }
  },
  syncLocalDiagnostics: (reason = 'auto', changedKeys = []) => {
    const { totals, dailySummaries } = db.computeLocalDiagnostics();
    try {
      localStorage.setItem('hotelpro_analytics_totals', JSON.stringify(totals));
      localStorage.setItem('hotelpro_daily_summaries', JSON.stringify(dailySummaries));
    } catch (e) {
      console.warn('Could not persist local diagnostics:', e);
    }

    if (reason !== 'startup' && reason !== 'cross_tab') {
      const detail = changedKeys.length ? ` (${changedKeys.join(', ')})` : '';
      db.appendLocalAuditLog(
        reason,
        `Synced demo diagnostics${detail}: ₹${totals.totalRevenue.toFixed(2)} across ${totals.totalBills} bill(s)`,
        totals.totalRevenue
      );
    }

    _lastSyncStatus = {
      backend: 'demo_local',
      state: 'demo_synced',
      lastSyncAt: totals.updatedAt,
      message: 'Auto-synced locally across demo accounts. Sign in with Google for Firebase cloud sync.'
    };

    window.dispatchEvent(new CustomEvent('hotelpro:sync-status', { detail: { ..._lastSyncStatus, localTotals: totals } }));
    return { ok: true, totals, dailySummaries, totalDaysPersisted: dailySummaries.length };
  },
  flushFirebaseSync: async () => {
    if (_syncInFlight) return;
    if (_dirtyKeys.size === 0) return;

    const keysToPush = Array.from(_dirtyKeys);
    _dirtyKeys.clear();

    // Always keep local demo diagnostics automatically synced whenever tracked data changes
    if (keysToPush.some((k) => DIAGNOSTICS_ROLLUP_KEYS.has(k))) {
      db.syncLocalDiagnostics('data_change', keysToPush);
    }

    if (!window.firebaseSync || typeof window.firebaseSync.isCloudActive !== 'function' || !window.firebaseSync.isCloudActive()) {
      return;
    }

    _syncInFlight = true;

    try {
      for (const k of keysToPush) {
        const val = db.get(k, null);
        if (val !== null && val !== undefined) {
          await window.firebaseSync.syncKey(k, val);
        }
      }
      _lastSyncStatus = window.firebaseSync.getStatus();
    } catch (err) {
      console.error('Firebase sync failed:', err);
      _lastSyncStatus = { backend: 'firebase', state: 'error', message: err.message || 'Firebase sync error.' };
      window.dispatchEvent(new CustomEvent('hotelpro:storage-error', { detail: err.message }));
    } finally {
      _syncInFlight = false;
      if (_dirtyKeys.size > 0) {
        db.flushFirebaseSync();
      }
    }
  },
  triggerBackup: (immediate = false) => {
    if (window.firebaseSync && typeof window.firebaseSync.isCloudActive === 'function' && window.firebaseSync.isCloudActive()) {
      if (immediate) {
        return window.firebaseSync.syncAllNow();
      }
      const keys = ['hotel_settings', 'business_date', 'products', 'tables', 'active_orders', 'orders', 'kots', 'inventory_logs', 'accounting', 'suppliers', 'supplier_logs', 'excise_closing'];
      keys.forEach((k) => _dirtyKeys.add(k));
      return db.flushFirebaseSync();
    }
    return Promise.resolve(db.syncLocalDiagnostics('manual_sync'));
  },
  ensureDefaultCatalog: (skipBackup = true) => {
    const existing = Array.isArray(db.get('products', [])) ? db.get('products', []) : [];
    const byId = new Map();
    existing.forEach((p) => {
      if (p && p.id !== undefined && p.id !== null) {
        byId.set(String(p.id), p);
      }
    });

    let added = 0;
    let updated = 0;
    const merged = [...existing];

    DEFAULT_PRODUCTS.forEach((tpl) => {
      const id = String(tpl.id);
      if (!byId.has(id)) {
        const clone = { ...tpl };
        merged.push(clone);
        byId.set(id, clone);
        added += 1;
      } else {
        const cur = byId.get(id);
        // Backfill missing bottle/unit metadata without overwriting custom prices or stock
        if (tpl.bottleSizeMl && !cur.bottleSizeMl) {
          cur.bottleSizeMl = tpl.bottleSizeMl;
          updated += 1;
        }
        if (tpl.pegPrice30ml && cur.pegPrice30ml === undefined) {
          cur.pegPrice30ml = tpl.pegPrice30ml;
          updated += 1;
        }
        if (tpl.unit && !cur.unit) {
          cur.unit = tpl.unit;
          updated += 1;
        }
      }
    });

    if (added > 0 || updated > 0 || existing.length === 0) {
      db.set('products', merged, skipBackup);
    }

    return { total: merged.length, added, updated, products: merged };
  }
};

// Initialize DB if empty or outdated
const CURRENT_SEED_VERSION = 'v6';
const isOldSeed = localStorage.getItem('hotelpro_seeded') && !localStorage.getItem(`hotelpro_seeded_${CURRENT_SEED_VERSION}`);

if (!localStorage.getItem('hotelpro_seeded') || isOldSeed) {
  if (isOldSeed) {
    db.set('products', DEFAULT_PRODUCTS, true);
    // Force updating tables to ensure Counter exists
    const existingTables = db.get('tables', []);
    if (!existingTables.some(t => t.number.toLowerCase() === 'counter')) {
      existingTables.push({ id: 16, number: 'Counter', capacity: 1, status: 'available', waiter: '', time: '', amount: 0 });
      db.set('tables', existingTables, true);
    }
  } else {
    db.set('users', DEFAULT_USERS, true);
    db.set('products', DEFAULT_PRODUCTS, true);
    db.set('tables', DEFAULT_TABLES, true);
    db.set('orders', [], true); // Completed/Invoiced Orders
    db.set('active_orders', {}, true); // Ongoing orders by Table ID
    db.set('kots', [], true); // KOT list
    db.set('inventory_logs', [
      { id: 'L1001', date: '2026-06-12', name: 'Basmati Rice', qty: 100, price: 95, supplier: 'Anand Trader', type: 'in' },
      { id: 'L1002', date: '2026-06-13', name: 'Refined Oil', qty: 50, price: 140, supplier: 'Ration Store', type: 'in' }
    ], true);
    db.set('accounting', [
      { id: 'T1001', date: '2026-06-14', description: 'Opening Cash Balance', type: 'credit', category: 'Capital', amount: 10000 },
      { id: 'T1002', date: '2026-06-14', description: 'Bought Kitchen Supplies', type: 'debit', category: 'Kitchen Expense', amount: 2500 }
    ], true);
    db.set('excise_closing', [], true);
    db.set('seeded', true, true);
  }
  localStorage.setItem('hotelpro_seeded', 'true');
  localStorage.setItem(`hotelpro_seeded_${CURRENT_SEED_VERSION}`, 'true');
}

// Ensure Counter table exists and tables are strictly sorted (Table 1..15, Counter)
const currentTables = db.get('tables', []);
if (currentTables.length > 0) {
  let tablesChanged = false;
  if (!currentTables.some(t => String(t.number || '').toLowerCase() === 'counter')) {
    const maxId = Math.max(...currentTables.map(t => Number(t.id) || 0), 0);
    currentTables.push({ id: maxId + 1, number: 'Counter', capacity: 1, status: 'available', waiter: '', time: '', amount: 0 });
    tablesChanged = true;
  }
  const sortedTables = sortTables(currentTables);
  const orderChanged = sortedTables.some((t, i) => t.id !== currentTables[i].id);
  if (tablesChanged || orderChanged) {
    db.set('tables', sortedTables, true);
  }
}

// Ensure users array is initialized and populated with default accounts
const currentUsers = db.get('users', null);
if (!currentUsers || !Array.isArray(currentUsers) || currentUsers.length === 0) {
  db.set('users', DEFAULT_USERS, true);
}

// Make sure all stock items have a counterStock value initialized
const isStockItem = (item) => {
  if (!item) return false;
  return !!item.isBar || item.type === 'snacks' || item.type === 'dessert' || item.type === 'cold drinks' || item.type === 'tobacco';
};

const currentProducts = db.get('products', []) || [];
let updatedProducts = false;

currentProducts.forEach(p => {
  if (isStockItem(p) && p.counterStock === undefined) {
    p.counterStock = 0;
    updatedProducts = true;
  }
  if ((p.isBar || p.unit === 'Bottle' || p.unit === 'Peg') && !p.bottleSizeMl) {
    if (p.category === 'Beer') p.bottleSizeMl = 650;
    else p.bottleSizeMl = 750;
    updatedProducts = true;
  }
});
if (updatedProducts) {
  db.set('products', currentProducts, true);
}

// Ensure suppliers and supplier_logs are initialized
const currentSuppliers = db.get('suppliers', null);
if (!currentSuppliers) {
  const defaultSuppliers = [
    { id: 'SUP-001', name: 'Ramesh Distributors', contact: '9876543210', address: 'Main Bazar' },
    { id: 'SUP-002', name: 'Sula Distributors', contact: '8765432109', address: 'Vineyard Rd' },
    { id: 'SUP-003', name: 'Anand Trader', contact: '7654321098', address: 'Grain Market' }
  ];
  db.set('suppliers', defaultSuppliers, true);
}

const currentSupplierLogs = db.get('supplier_logs', null);
if (!currentSupplierLogs) {
  db.set('supplier_logs', [], true);
}

// Ensure hotel_settings is initialized with new name 'Hotel Hans Imperial & Bar'
const currentSettings = db.get('hotel_settings', null);
if (!currentSettings || currentSettings.hotelName === 'HotelPro Hotel & Bar') {
  db.set('hotel_settings', {
    hotelName: 'Hotel Hans Imperial & Bar',
    address: 'Vadala Road, Dhangaon, Paithan',
    gstin: '27AGRPP4249H1ZU',
    phone: '7057514444',
    serviceCharge: 5
  }, true);
}

// Global active app states
const STATE = {
  currentUser: db.get('session_user', null),
  activeTab: db.get('state_activeTab', 'dashboard'),
  selectedTableId: db.get('state_selectedTableId', null), // table currently loaded for active ordering
  activeOrderItems: [],  // items for current billing panel scratchpad
  billingSearchQuery: '',
  billingSelectedCategory: 'All',
  managerBillingSubTab: db.get('state_managerBillingSubTab', 'active'), // default sub-tab for manager billing: 'active' (orders) or 'new' (order taking)
  activeWaiterName: '',
  orderComment: '',
  sidebarCollapsed: false,
  lightMode: false,
  reportDeptFilter: 'all'
};

// Ensure full 162-item Hotel Hans Imperial catalog is present for all accounts
try {
  db.ensureDefaultCatalog(true);
} catch {
  /* ignore */
}

// Expose globally
window.DEFAULT_CATALOG = DEFAULT_PRODUCTS;
window.DB = db;
window.STATE = STATE;
window.PHYSICAL_WAITERS = PHYSICAL_WAITERS;
window.TABLE_SHORTCUT_KEYS = TABLE_SHORTCUT_KEYS;
window.sortTables = sortTables;
window.sortOrders = sortOrders;

// Auto-sync diagnostics by default on startup (including demo accounts)
try {
  db.syncLocalDiagnostics('startup');
} catch {
  /* ignore */
}

// Keep demo diagnostics live-synced across multiple browser tabs
window.addEventListener('storage', (event) => {
  if (!event.key || !event.key.startsWith('hotelpro_')) return;
  const cleanKey = event.key.replace('hotelpro_', '');
  if (cleanKey === 'analytics_totals' || cleanKey === 'daily_summaries' || cleanKey === 'audit_logs') {
    window.dispatchEvent(new CustomEvent('hotelpro:sync-status', { detail: { state: 'demo_synced', source: 'cross_tab' } }));
    return;
  }
  if (DIAGNOSTICS_ROLLUP_KEYS.has(cleanKey)) {
    db.syncLocalDiagnostics('cross_tab', [cleanKey]);
    window.dispatchEvent(new CustomEvent('hotelpro:data-synced'));
  }
});
