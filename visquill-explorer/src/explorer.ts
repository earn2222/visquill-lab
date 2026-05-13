import './explorer.css'
import {PackageConfig, PACKAGES} from "./packages.ts";
import {VisQuill} from "@visquill/visquill-gdk";

interface DemoFile {
  name: string
  category: string
  description?: string
  folderPath: string
  tsFiles: Array<{
    path: string
    content: string
    fileName: string
  }>
  cssFile?: {
    path: string
    content: string
    fileName: string
  }
  scssFile?: {
    path: string
    content: string
    fileName: string
  }
  mdFile?: {
    path: string
    html: string
    fileName: string
  }
  slug: string
  hasDemoTs: boolean
}

interface DemoManifest {
  demos: DemoFile[]
  categories: string[]
  generatedAt: string
}

// DOM elements
const list = document.getElementById('demo-list')
const homeButton = document.getElementById('home-button')

// Preview stages
const previewStage = document.getElementById('preview-stage')!

// State
let currentDemo: DemoFile | null = null
let currentDemoModules = new Map<string, any>()
let currentStyleId: string | null = null

const loadedPackages = new Map<string, DemoManifest>()
const packageElements = new Map<string, HTMLElement>()

/**
 * Sort categories according to provided category order
 */
function sortCategories(categories: string[], categoryOrder: string[]): string[] {
  return categories.sort((a, b) => {
    const indexA = categoryOrder.indexOf(a)
    const indexB = categoryOrder.indexOf(b)
    if (indexA !== -1 && indexB !== -1) return indexA - indexB
    if (indexA !== -1) return -1
    if (indexB !== -1) return 1
    return a.localeCompare(b)
  })
}

/**
 * Build the content for a loaded package
 */
function buildPackageContent(pkg: PackageConfig, manifest: DemoManifest) {
  const packageContent = packageElements.get(pkg.name)
  if (!packageContent) return

  packageContent.innerHTML = ''

  const categoryMap = new Map<string, DemoFile[]>()

  manifest.demos.forEach(demo => {
    if (!categoryMap.has(demo.category)) {
      categoryMap.set(demo.category, [])
    }
    categoryMap.get(demo.category)!.push(demo)
  })

  const sortedCategories = sortCategories(manifest.categories, pkg.categoryOrder)

  sortedCategories.forEach((categoryName, categoryIndex) => {
    const demos = categoryMap.get(categoryName) || []

    const wrapper = document.createElement('div')
    wrapper.className = categoryIndex === 0 ? 'demo-category expanded' : 'demo-category'

    const titleDiv = document.createElement('div')
    titleDiv.className = 'demo-category-title'
    titleDiv.textContent = `${categoryName} (${demos.length})`
    titleDiv.onclick = () => {
      wrapper.classList.toggle('expanded')
    }

    const itemsDiv = document.createElement('div')
    itemsDiv.className = 'demo-category-list'

    demos.forEach(demo => {
      const item = document.createElement('div')
      item.className = 'demo-item'
      item.textContent = demo.name
      item.onclick = async () => {
        document.querySelectorAll('.demo-item').forEach(i => i.classList.remove('active'))
        item.classList.add('active')
        await loadDemo(demo, pkg.folder)
      }
      itemsDiv.appendChild(item)
    })

    wrapper.appendChild(titleDiv)
    wrapper.appendChild(itemsDiv)
    packageContent.appendChild(wrapper)
  })

  if (!currentDemo) {
    const firstItem = packageContent.querySelector('.demo-item')
    if (firstItem) {
      firstItem.classList.add('active')
    }
  }
}

/**
 * Load and display a demo
 */
async function loadDemo(demo: DemoFile, folder: string) {
  currentDemo = demo
  await runDemo(demo, folder)
}

/**
 * Dynamically import and execute the demo
 */
async function runDemo(demo: DemoFile, folder: string) {
  VisQuill.disposeAll()
  try {
    previewStage.innerHTML = ''
    currentDemoModules.clear()

    // Load all TypeScript modules
    for (const tsFile of demo.tsFiles) {
      let modulePath = import.meta.env.DEV
          ? tsFile.path
          : tsFile.path.replace(/\.ts$/, '.js')

      modulePath = folder + modulePath

      if (!modulePath.startsWith('http') && !modulePath.startsWith(import.meta.env.BASE_URL)) {
        modulePath = import.meta.env.BASE_URL + modulePath
      }

      const module = await import(/* @vite-ignore */ modulePath)
      currentDemoModules.set(tsFile.fileName, module)
    }

    // Inject CSS — remove the previous demo's style first
    injectCSS(demo.slug, demo.cssFile?.content ?? demo.scssFile?.content ?? null)

    // Find run method — prefer demo.ts, fall back to first module with run()
    let runMethod = null

    if (demo.hasDemoTs) {
      const demoModule = currentDemoModules.get('demo.ts')
      if (demoModule && typeof demoModule.run === 'function') {
        runMethod = demoModule.run
      }
    }

    if (!runMethod) {
      for (const [, module] of currentDemoModules) {
        if (typeof module.run === 'function') {
          runMethod = module.run
          break
        }
      }
    }

    if (runMethod) {
      runMethod(previewStage)
    } else {
      console.warn('No run method found in any module')
    }
  } catch (error) {
    const message = `<div style="padding: 20px; color: #e53e3e;">Failed to load demo: ${error}</div>`
    previewStage.innerHTML = message
    console.error('Failed to run demo:', error)
  }
}

/**
 * Inject CSS for the current demo, removing the previous demo's styles.
 */
function injectCSS(slug: string, cssContent: string | null | undefined) {
  // Remove the previous demo's style tag
  if (currentStyleId) {
    document.getElementById(currentStyleId)?.remove()
    currentStyleId = null
  }

  if (!cssContent) return

  const styleId = `demo-style-${slug}`
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = cssContent
  document.head.appendChild(style)
  currentStyleId = styleId
}

/**
 * Load and display the home screen
 */
async function loadHomePackage() {
  const homePkg = PACKAGES.find(pkg => pkg.isHome)
  if (!homePkg) return

  const manifestUrl = `${import.meta.env.BASE_URL}${homePkg.manifestFile}`
  const response = await fetch(manifestUrl)
  if (!response.ok) throw new Error(`Failed to fetch home manifest: ${response.status}`)
  const manifest: DemoManifest = await response.json()

  loadedPackages.set(homePkg.name, manifest)
}

/**
 * Show the home screen
 */
async function showHomeScreen() {
  const homePkg = PACKAGES.find(pkg => pkg.isHome)
  if (!homePkg) return

  const manifest = loadedPackages.get(homePkg.name)
  if (!manifest || manifest.demos.length === 0) return

  const homeDemo = manifest.demos[0]
  await loadDemo(homeDemo, homePkg.folder)

  currentDemo = null
  currentDemoModules.clear()
}

/**
 * Load a package manifest and populate its content
 */
async function loadPackage(pkg: PackageConfig) {
  try {
    if (loadedPackages.has(pkg.name)) return

    const manifestUrl = `${import.meta.env.BASE_URL}${pkg.manifestFile}`
    const response = await fetch(manifestUrl)
    if (!response.ok) throw new Error(`Failed to fetch manifest for ${pkg.name}: ${response.status}`)
    const manifest: DemoManifest = await response.json()

    loadedPackages.set(pkg.name, manifest)
    console.log(`📦 Loaded ${manifest.demos.length} items from ${pkg.name}`)

    buildPackageContent(pkg, manifest)
  } catch (error) {
    console.error(`Failed to load package ${pkg.name}:`, error)
    const packageContent = packageElements.get(pkg.name)
    if (packageContent) {
      packageContent.innerHTML = '<div style="padding: 20px; color: #e53e3e;">Failed to load package.</div>'
    }
  }
}

/**
 * Build the sidebar with all package sections
 */
function buildPackageSidebar() {
  if (!list) return
  list.innerHTML = ''

  PACKAGES.filter(pkg => !pkg.isHome).forEach(pkg => {
    const packageWrapper = document.createElement('div')
    packageWrapper.className = 'package-section'

    const packageTitle = document.createElement('div')
    packageTitle.className = 'package-title'
    packageTitle.textContent = pkg.name
    packageTitle.onclick = async () => {
      const wasExpanded = packageWrapper.classList.contains('expanded')
      if (!wasExpanded) {
        packageWrapper.classList.add('expanded')
        if (!loadedPackages.has(pkg.name)) {
          await loadPackage(pkg)
        }
      } else {
        packageWrapper.classList.remove('expanded')
      }
    }

    const packageContent = document.createElement('div')
    packageContent.className = 'package-content'

    packageWrapper.appendChild(packageTitle)
    packageWrapper.appendChild(packageContent)
    list.appendChild(packageWrapper)

    packageElements.set(pkg.name, packageContent)
  })
}

/**
 * Load manifest and build UI
 */
async function init() {
  try {
    // Skip home screen and load the first blueprint demo instead
    const blueprintsPkg = PACKAGES.find(pkg => pkg.folder === 'blueprints')
    if (blueprintsPkg) {
      await loadPackage(blueprintsPkg)
      const manifest = loadedPackages.get(blueprintsPkg.name)
      if (manifest && manifest.demos.length > 0) {
        const dataLensDemo = manifest.demos.find(d => d.slug.includes('data-lens')) || manifest.demos[0]
        await loadDemo(dataLensDemo, blueprintsPkg.folder)
      }
    }

    const defaultPackage = PACKAGES.find(pkg => pkg.expandByDefault)
    if (defaultPackage) {
      await loadPackage(defaultPackage)
    }
  } catch (error) {
    console.error('Failed to initialize:', error)
    list.innerHTML = '<div style="padding: 20px; color: #e53e3e;">Failed to initialize package explorer.</div>'
  }
}

init()