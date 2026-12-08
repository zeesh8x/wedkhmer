/** Plain-language starting drafts that describe how the software behaves. Have a lawyer review them for your business. */
import type { Locale } from "@/types";
export type Doc = "terms" | "privacy" | "refunds";
type Text = { title: string; sections: [string, string][] };
export const legal: Record<Doc, Record<Locale, Text>> = {
  terms: {
    en: { title: "Terms of service", sections: [
      ["The service", "WedKhmer lets you design a digital wedding invitation, publish it at a web address and collect replies. You need an account to save and publish."],
      ["Plans and payment", "Each plan is paid once for one wedding. You pay by KHQR. The plan is activated when the Bakong bank network reports the payment, or when a person confirms the money arrived. Sending a screenshot is not itself a payment confirmation."],
      ["Your content", "You keep the rights to your photographs, words and music. Upload only material you have the right to use. We may take down invitations that are unlawful, abusive or that impersonate someone."],
      ["Wedding gifts", "Gifts go directly from your guests to your own bank account through your KHQR. WedKhmer never receives or holds them and cannot verify, reverse or guarantee them."],
      ["Availability", "We work to keep invitations online but cannot promise uninterrupted service. Keep your own copy of important guest information."],
      ["Closing your account", "You can delete your account in Settings. This takes your invitations offline and removes your wedding data."]] },
    km: { title: "លក្ខខណ្ឌប្រើប្រាស់", sections: [
      ["សេវាកម្ម", "WedKhmer ឱ្យអ្នករចនាធៀបការឌីជីថល ផ្សព្វផ្សាយលើអ៊ីនធឺណិត និងទទួលការឆ្លើយតប។ ត្រូវមានគណនីដើម្បីរក្សាទុក និងផ្សព្វផ្សាយ។"],
      ["កញ្ចប់ និងការបង់ប្រាក់", "បង់ម្ដងសម្រាប់ពិធីមួយ តាម KHQR។ កញ្ចប់ដំណើរការពេលបណ្ដាញ Bakong រាយការណ៍ការបង់ប្រាក់ ឬពេលមនុស្សបញ្ជាក់ថាប្រាក់បានចូល។ ការផ្ញើរូបថតអេក្រង់មិនមែនជាការបញ្ជាក់ការបង់ប្រាក់ទេ។"],
      ["មាតិការបស់អ្នក", "រូបថត ពាក្យ និងតន្ត្រី នៅតែជាកម្មសិទ្ធិរបស់អ្នក។ ផ្ទុកឡើងតែអ្វីដែលអ្នកមានសិទ្ធិប្រើ។ យើងអាចដកធៀបដែលខុសច្បាប់ ឬក្លែងបន្លំ។"],
      ["ចំណងដៃ", "ប្រាក់ពីភ្ញៀវចូលគណនីធនាគាររបស់អ្នកដោយផ្ទាល់។ WedKhmer មិនទទួល ឬរក្សាទុកប្រាក់នោះទេ ហើយមិនអាចផ្ទៀងផ្ទាត់ ឬធានាបានឡើយ។"],
      ["ការដំណើរការ", "យើងខិតខំរក្សាធៀបឱ្យដំណើរការ ប៉ុន្តែមិនអាចធានាថាគ្មានការរអាក់រអួល។ សូមរក្សាច្បាប់ចម្លងព័ត៌មានភ្ញៀវ។"],
      ["ការបិទគណនី", "អ្នកអាចលុបគណនីក្នុងការកំណត់។ ធៀបនឹងត្រូវបិទ ហើយទិន្នន័យពិធីត្រូវលុប។"]] },
  },
  privacy: {
    en: { title: "Privacy", sections: [
      ["What we keep", "Your name, email and a one-way hash of your password. The wedding details, photos, music and KHQR you add. Guest names, phone numbers and seats that you enter. Replies, wishes and gift notes that guests send. For purchases: the payer name, transaction number and screenshot."],
      ["Who can see it", "A published invitation is visible to anyone who has its address, including its photos and your gift KHQR. Each guest sees only their own name and reply, plus the public wishes. To detect a payment we send the Bakong network a code derived from the payment QR. Our operators see payment evidence you upload."],
      ["Cookies", "We use a cookie to keep you signed in and one to remember your language. We do not use advertising trackers."],
      ["Deletion", "Deleting your account removes your weddings, guests, replies and files. We keep a record of confirmed payments (order code, plan, amount, bank transaction number) without your name or screenshot, for accounting. Backups expire on their own schedule."],
      ["Contact", "Ask us to correct or delete data using the details on the contact page."]] },
    km: { title: "ឯកជនភាព", sections: [
      ["អ្វីដែលយើងរក្សា", "ឈ្មោះ អ៊ីមែល និងពាក្យសម្ងាត់ដែលបានបំប្លែងមិនអាចអានត្រឡប់។ ព័ត៌មានពិធី រូបថត តន្ត្រី និង KHQR។ ឈ្មោះ លេខទូរស័ព្ទ និងចំនួនកៅអីភ្ញៀវ។ ការឆ្លើយតប សារជូនពរ និងកំណត់ចំណាំចំណងដៃ។ សម្រាប់ការទិញ៖ ឈ្មោះអ្នកបង់ លេខប្រតិបត្តិការ និងរូបថតអេក្រង់។"],
      ["អ្នកណាអាចមើល", "អ្នកដែលមានតំណធៀបដែលបានផ្សព្វផ្សាយអាចមើលបាន រួមទាំងរូបថត និង KHQR។ ភ្ញៀវម្នាក់ៗឃើញតែព័ត៌មានខ្លួន និងសារជូនពរសាធារណៈ។ ដើម្បីរកការបង់ប្រាក់ យើងផ្ញើកូដដែលបង្កើតពី QR ទៅបណ្ដាញ Bakong។ បុគ្គលិកយើងមើលភស្តុតាងដែលអ្នកផ្ទុកឡើង។"],
      ["ខូគី", "យើងប្រើខូគីដើម្បីរក្សាការចូលគណនី និងភាសា។ យើងមិនប្រើការតាមដានផ្សាយពាណិជ្ជកម្មទេ។"],
      ["ការលុប", "ការលុបគណនីនឹងលុបពិធី ភ្ញៀវ ការឆ្លើយតប និងឯកសារ។ យើងរក្សាកំណត់ត្រាការបង់ប្រាក់ដោយគ្មានឈ្មោះ ឬរូបថត សម្រាប់គណនេយ្យ។"],
      ["ទំនាក់ទំនង", "សូមទាក់ទងយើងតាមទំព័រទំនាក់ទំនង ដើម្បីកែ ឬលុបទិន្នន័យ។"]] },
  },
  refunds: {
    en: { title: "Refunds", sections: [
      ["Full refund", "If you paid and have not published the invitation, ask within 7 days of confirmation for a full refund."],
      ["Mistakes", "A double payment or an overpayment is returned."],
      ["After publishing", "Once an invitation has been published the plan is not refundable, unless a fault on our side stops it working and we cannot fix it before your wedding."],
      ["How to ask", "Contact us with your order code. Refunds go back to the account that paid."]] },
    km: { title: "ការសងប្រាក់", sections: [
      ["សងពេញ", "បើអ្នកបានបង់ ហើយមិនទាន់ផ្សព្វផ្សាយធៀប អាចស្នើសុំសងពេញក្នុងរយៈពេល ៧ ថ្ងៃ។"],
      ["កំហុស", "ការបង់ពីរដង ឬបង់លើស នឹងត្រូវសងវិញ។"],
      ["ក្រោយផ្សព្វផ្សាយ", "ក្រោយផ្សព្វផ្សាយ មិនអាចសងប្រាក់ទេ លើកលែងតែកំហុសខាងយើងធ្វើឱ្យធៀបប្រើមិនបាន ហើយមិនអាចជួសជុលមុនថ្ងៃពិធី។"],
      ["របៀបស្នើ", "ទាក់ទងយើងដោយភ្ជាប់លេខកូដការបញ្ជាទិញ។ ប្រាក់សងទៅគណនីដែលបានបង់។"]] },
  },
};
