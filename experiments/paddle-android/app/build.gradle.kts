plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}
android {
    namespace = "io.github.hosseinzamaninasab.bookworm.ocrbench"
    compileSdk = 35
    defaultConfig {
        applicationId = "io.github.hosseinzamaninasab.bookworm.ocrbench"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "0.1.0"
        ndk { abiFilters.addAll(listOf("arm64-v8a", "x86_64")) }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
    packaging {
        jniLibs { pickFirsts.add("**/libc++_shared.so") }
        resources { excludes.addAll(listOf("META-INF/DEPENDENCIES", "META-INF/LICENSE*", "META-INF/NOTICE*")) }
    }
}
dependencies {
    implementation(project(":ppocr-sdk"))
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("cz.adaptech.tesseract4android:tesseract4android-openmp:4.9.0")
}
